const tar = require('tar')
const { minimatch } = require('minimatch')

const normalizeMatch = str => str
  .replace(/\\+/g, '/')
  .replace(/^\.\/|^\./, '')

// files and refs are mutating params
// filterFiles, item, prefix and opts are read-only options
const untar = ({ files, refs }, { filterFiles, item, prefix }) =>
  tar.list({
    input: item,
    filter: (path, entry) => {
      const fileMatch = () =>
        (!filterFiles.length ||
          filterFiles.some(f => {
            const pattern = normalizeMatch(f)
            return minimatch(
              normalizeMatch(path),
              `{package/,}${pattern}`,
              { matchBase: pattern.startsWith('*') }
            )
          }))

      // expands usage of simple path filters, e.g: lib or src/
      const folderMatch = () =>
        filterFiles.some(f =>
          normalizeMatch(path).startsWith(normalizeMatch(f)) ||
          normalizeMatch(path).startsWith(`package/${normalizeMatch(f)}`))

      return entry.type === 'File' && (fileMatch() || folderMatch())
    },
    // the body of an entry must be read before the next entry
    onEntry: async entry => {
      const key = entry.path.replace(/^[^/]+\/?/, '')
      files.add(key)
      refs.set(`${prefix}${key}`, {
        // not entry.text(), which drops a byte order mark
        content: Buffer.from(await entry.bytes()).toString('utf8'),
        mode: `100${entry.mode.toString(8)}`,
      })
    },
  })

const readTarballs = async (tarballs, opts = {}) => {
  const files = new Set()
  const refs = new Map()
  const arr = [].concat(tarballs)

  const filterFiles = opts.diffFiles || []

  for (const i of arr) {
    await untar({
      files,
      refs,
    }, {
      item: i.item,
      prefix: i.prefix,
      filterFiles,
    })
  }

  return {
    files,
    refs,
  }
}

module.exports = readTarballs
