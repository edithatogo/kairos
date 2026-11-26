#![cfg(not(test))]
#![forbid(unsafe_code)]

#[allow(dead_code)]
#[path = "../../tests/held_out_checkpoint_branching.rs"]
mod fixture;

fn main() {
    fixture::resource_child::run();
}
