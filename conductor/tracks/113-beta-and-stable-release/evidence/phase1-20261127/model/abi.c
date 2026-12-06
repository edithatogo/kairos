#define _DARWIN_C_SOURCE
#include "kairo_ecs.h"

#include <assert.h>
#include <dlfcn.h>
#include <inttypes.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const struct {
    const char *label;
    uint64_t tick;
    int32_t priority;
} bookings[] = {
    {"tail", 11, -20},
    {"tie-b", 7, 0},
    {"front", 5, 50},
    {"tie-a", 7, 0},
    {"late-priority", 7, 3},
    {"lead", 7, -1},
    {"drop", 7, -5},
};
enum { BOOKED = sizeof(bookings) / sizeof(bookings[0]), DROP = BOOKED - 1 };

int main(int argc, char **argv) {
    assert(argc == 2);
    void *version_symbol = dlsym(RTLD_DEFAULT, "kairo_ecs_ffi_version");
    Dl_info loaded;
    char actual[PATH_MAX], expected[PATH_MAX];
    assert(version_symbol != NULL && dladdr(version_symbol, &loaded));
    assert(realpath(loaded.dli_fname, actual) && realpath(argv[1], expected));
    assert(strcmp(actual, expected) == 0);
    assert(kairo_ecs_ffi_version() == 1);

    unsigned previous = 0;
    puts("ordinal,tick,event");
    for (size_t n = 0; n <= DROP; n++) {
        KairoEcsEngineHandle engine = kairo_ecs_engine_new();
        assert(engine != 0);
        KairoEcsEventHandle handles[BOOKED];
        for (size_t i = 0; i < BOOKED; i++) {
            handles[i] = kairo_ecs_schedule_at(
                engine, bookings[i].tick, bookings[i].priority, (uint32_t)i);
            assert(handles[i] != 0);
        }
        assert(kairo_ecs_cancel_event(engine, handles[DROP]) == KAIRO_ECS_OK);
        assert(kairo_ecs_cancel_event(engine, handles[DROP]) == KAIRO_ECS_ERR_NOT_FOUND);
        for (size_t i = 0; i < n; i++) {
            assert(kairo_ecs_step(engine) == KAIRO_ECS_OK);
        }
        if (n == DROP) {
            assert(kairo_ecs_step(engine) == KAIRO_ECS_OK);
        }
        KairoEcsStats stats = kairo_ecs_stats(engine);
        assert(stats.scheduled_events == BOOKED);
        assert(stats.dispatched_events == n);
        assert(stats.cancelled_events == 1);
        assert(stats.pending_events == DROP - n);
        assert(kairo_ecs_engine_current_time(engine) == stats.now_ticks);

        unsigned retired = 0;
        for (size_t i = 0; i < DROP; i++) {
            KairoEcsStatusCode status = kairo_ecs_cancel_event(engine, handles[i]);
            assert(status == KAIRO_ECS_OK || status == KAIRO_ECS_ERR_NOT_FOUND);
            if (status == KAIRO_ECS_ERR_NOT_FOUND) {
                retired |= 1U << i;
            }
        }
        assert((retired & previous) == previous);
        unsigned newly_retired = retired ^ previous;
        if (n == 0) {
            assert(newly_retired == 0 && stats.now_ticks == 0);
        } else {
            assert(newly_retired && (newly_retired & (newly_retired - 1)) == 0);
            for (size_t i = 0; i < DROP; i++) {
                if (newly_retired == (1U << i)) {
                    printf("%zu,%" PRIu64 ",%s\n", n, stats.now_ticks, bookings[i].label);
                }
            }
        }
        previous = retired;

        KairoEcsEventHandle before_reset =
            kairo_ecs_schedule_after(engine, 1, 0, 0);
        assert(before_reset != 0);
        assert(kairo_ecs_engine_reset(engine) == KAIRO_ECS_OK);
        assert(kairo_ecs_cancel_event(engine, before_reset) == KAIRO_ECS_ERR_NOT_FOUND);
        assert(kairo_ecs_stats(engine).pending_events == 0);
        assert(kairo_ecs_engine_free(engine) == KAIRO_ECS_OK);
        assert(kairo_ecs_engine_free(engine) == KAIRO_ECS_ERR_ALREADY_FREED);
        assert(kairo_ecs_step(engine) == KAIRO_ECS_ERR_NOT_FOUND);
    }
}
