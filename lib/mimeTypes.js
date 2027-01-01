// lib/mimeTypes.js

export const RAW_IMAGE_EXTENSIONS = [
    '3fr', 'ari', 'arw', 'bay', 'cap', 'cine', 'cr2', 'cr3', 'crw',
    'cs1', 'dcr', 'dcs', 'dng', 'drf', 'eip', 'erf', 'fff', 'gpr',
    'iiq', 'k25', 'kdc', 'mef', 'mos', 'mrw', 'nef', 'nrw', 'orf',
    'pef', 'ptx', 'pxn', 'qtk', 'raf', 'raw', 'rdc', 'rw2', 'rwl',
    'rwz', 'sr2', 'srf', 'srw', 'x3f'
];

export function getMimeType(filename) {
    const ext = String(filename || '').toLowerCase().split('.').pop();

    const mimeTypes = {
        'html': 'text/html',
        'htm': 'text/html',
        'css': 'text/css',
        'less': 'text/x-less',
        'scss': 'text/x-scss',
        'sass': 'text/x-sass',
        'js': 'application/javascript',
        'json': 'application/json',
        'csv': 'text/csv',
        'txt': 'text/plain',
        'md': 'text/markdown',
        'markdown': 'text/markdown',
        'xml': 'application/xml',

        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'bmp': 'image/bmp',
        'svg': 'image/svg+xml',
        'webp': 'image/webp',
        'avif': 'image/avif',
        'tif': 'image/tiff',
        'tiff': 'image/tiff',
        'ico': 'image/x-icon',

        'mp4': 'video/mp4',
        'avi': 'video/avi',
        'mov': 'video/quicktime',
        'wmv': 'video/x-ms-wmv',
        'flv': 'video/x-flv',
        'webm': 'video/webm',
        'ogv': 'video/ogg',
        'mkv': 'video/x-matroska',
        'm4v': 'video/mp4',
        '3gp': 'video/3gpp',
        '3g2': 'video/3gpp2',
        'mpg': 'video/mpeg',
        'mpeg': 'video/mpeg',
        'mts': 'video/mp2t',
        'm2ts': 'video/mp2t',
        'mpe': 'video/mpeg',
        'mpv': 'video/mpeg',
        'm2v': 'video/mpeg',
        'vob': 'video/mpeg',
        'f4v': 'video/mp4',
        'divx': 'video/divx',

        'mp3': 'audio/mpeg',
        'wav': 'audio/wav',
        'ogg': 'audio/ogg',
        'flac': 'audio/flac',
        'aac': 'audio/aac',
        'acc': 'audio/aac',
        'm4a': 'audio/mp4',
        'm4b': 'audio/mp4',
        'oga': 'audio/ogg',
        'opus': 'audio/opus',
        'wma': 'audio/x-ms-wma',
        'aif': 'audio/aiff',
        'aiff': 'audio/aiff',
        'aifc': 'audio/aiff',
        'mid': 'audio/midi',
        'midi': 'audio/midi',
        'amr': 'audio/amr',

        'pdf': 'application/pdf',
        'doc': 'application/msword',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls': 'application/vnd.ms-excel',
        'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'ppt': 'application/vnd.ms-powerpoint',
        'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'odt': 'application/vnd.oasis.opendocument.text',
        'ods': 'application/vnd.oasis.opendocument.spreadsheet',
        'odp': 'application/vnd.oasis.opendocument.presentation',
        'epub': 'application/epub+zip',
        'rtf': 'application/rtf',
        'xps': 'application/vnd.ms-xpsdocument',
        'pages': 'application/vnd.apple.pages',
        'numbers': 'application/vnd.apple.numbers',
        'key': 'application/vnd.apple.keynote',

        'zip': 'application/zip',
        'rar': 'application/vnd.rar',
        '7z': 'application/x-7z-compressed',
        'tar': 'application/x-tar',
        'gz': 'application/gzip',
        'tgz': 'application/gzip',
        'bz2': 'application/x-bzip2',
        'xz': 'application/x-xz',
        'zst': 'application/zstd',
        'cab': 'application/vnd.ms-cab-compressed',
        'arj': 'application/x-arj',
        'iso': 'application/x-iso9660-image',
        'dmg': 'application/x-apple-diskimage',
        'deb': 'application/vnd.debian.binary-package',
        'rpm': 'application/x-rpm',

        'py': 'text/x-python',
        'java': 'text/x-java-source',
        'cpp': 'text/x-c++src',
        'c': 'text/x-csrc',
        'php': 'application/x-httpd-php',
        'rb': 'text/x-ruby',
        'go': 'text/x-go',
        'rs': 'text/x-rust',
        'ts': 'application/typescript',
        'tsx': 'text/tsx',
        'cts': 'application/typescript',
        'jsx': 'text/jsx',
        'vue': 'text/x-vue',
        'svelte': 'text/x-svelte',
        'mjs': 'application/javascript',
        'cjs': 'application/javascript',
        'jsonc': 'application/json',
        'mdx': 'text/markdown',
        'dart': 'text/x-dart',
        'kt': 'text/x-kotlin',
        'kts': 'text/x-kotlin',
        'scala': 'text/x-scala',
        'groovy': 'text/x-groovy',
        'lua': 'text/x-lua',
        'pl': 'text/x-perl',
        'r': 'text/x-r',
        'ex': 'text/x-elixir',
        'exs': 'text/x-elixir',
        'erl': 'text/x-erlang',
        'hrl': 'text/x-erlang',
        'hs': 'text/x-haskell',
        'clj': 'text/x-clojure',
        'cljs': 'text/x-clojure',
        'cljc': 'text/x-clojure',
        'fs': 'text/x-fsharp',
        'fsx': 'text/x-fsharp',
        'vb': 'text/x-vb',
        'hpp': 'text/x-c++hdr',
        'hxx': 'text/x-c++hdr',
        'cc': 'text/x-c++src',
        'cxx': 'text/x-c++src',
        'h': 'text/x-c',
        'cs': 'text/x-csharp',
        'swift': 'text/x-swift',
        'sql': 'text/x-sql',
        'sh': 'text/x-shellscript',
        'bash': 'text/x-shellscript',
        'ps1': 'text/x-powershell',
        'psm1': 'text/x-powershell',
        'zsh': 'text/x-shellscript',
        'fish': 'text/x-shellscript',
        'config': 'text/x-config',
        'dockerfile': 'text/x-dockerfile',
        'vim': 'text/x-vim',
        'coffee': 'text/x-coffeescript',
        'proto': 'text/x-protobuf',
        'handlebars': 'text/x-handlebars',
        'hbs': 'text/x-handlebars',
        'mustache': 'text/x-handlebars',
        'pug': 'text/x-pug',
        'jade': 'text/x-pug',
        'stylus': 'text/x-stylus',
        'styl': 'text/x-stylus',
        'ml': 'text/x-ocaml',
        'mli': 'text/x-ocaml',
        'pas': 'text/x-pascal',
        'pp': 'text/x-pascal',
        'asm': 'text/x-asm',
        's': 'text/x-asm',
        'bat': 'text/x-batch',
        'cmd': 'text/x-batch',
        'makefile': 'text/x-makefile',
        'mk': 'text/x-makefile',
        'cmake': 'text/x-cmake',
        'perl': 'text/x-perl',
        'ino': 'text/x-arduino',
        'graphql': 'application/graphql',
        'gql': 'application/graphql',
        'prisma': 'text/x-prisma',

        'ini': 'text/x-config',
        'conf': 'text/x-config',
        'cfg': 'text/x-config',
        'env': 'text/x-config',
        'log': 'text/plain',
        'yml': 'application/x-yaml',
        'yaml': 'application/x-yaml',
        'toml': 'application/toml',

        'ttf': 'font/ttf',
        'otf': 'font/otf',
        'woff': 'font/woff',
        'woff2': 'font/woff2',
        'eot': 'application/vnd.ms-fontobject'
    };

    return mimeTypes[ext] || 'application/octet-stream';
}

export function getMimeTypeCategory(filename) {
    const mimeType = getMimeType(filename);
    const ext = String(filename || '').toLowerCase().split('.').pop();

    if (RAW_IMAGE_EXTENSIONS.includes(ext)) return 'raw';
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType === 'application/pdf') return 'pdf';
    if (['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.oasis.opendocument.spreadsheet', 'application/vnd.apple.numbers'].includes(mimeType)) return 'spreadsheet';
    if (['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.oasis.opendocument.presentation', 'application/vnd.apple.keynote'].includes(mimeType)) return 'presentation';
    if ([
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.oasis.opendocument.text',
        'application/epub+zip',
        'application/rtf',
        'application/vnd.ms-xpsdocument',
        'application/vnd.apple.pages'
    ].includes(mimeType)) return 'document';
    if ([
        'application/zip',
        'application/vnd.rar',
        'application/x-7z-compressed',
        'application/x-tar',
        'application/gzip',
        'application/x-bzip2',
        'application/x-xz',
        'application/zstd',
        'application/vnd.ms-cab-compressed',
        'application/x-arj',
        'application/x-iso9660-image',
        'application/x-apple-diskimage',
        'application/vnd.debian.binary-package',
        'application/x-rpm'
    ].includes(mimeType)) return 'archive';

    if (isTextFile(filename)) {
        return ['text/plain', 'text/markdown', 'text/csv', 'application/json', 'application/xml'].includes(mimeType)
            ? 'text'
            : 'code';
    }
    return 'other';
}

export function getCodeLanguage(filename) {
    const languagesByMimeType = {
        'application/javascript': 'javascript',
        'application/typescript': 'typescript',
        'text/jsx': 'javascript',
        'text/tsx': 'typescript',
        'text/html': 'html',
        'text/css': 'css',
        'text/x-less': 'less',
        'text/x-scss': 'scss',
        'text/x-sass': 'scss',
        'text/x-python': 'python',
        'text/x-java-source': 'java',
        'text/x-csrc': 'c',
        'text/x-c++src': 'cpp',
        'text/x-c++hdr': 'cpp',
        'text/x-c': 'c',
        'text/x-csharp': 'csharp',
        'application/x-httpd-php': 'php',
        'text/x-ruby': 'ruby',
        'text/x-go': 'go',
        'text/x-rust': 'rust',
        'text/x-swift': 'swift',
        'text/x-kotlin': 'kotlin',
        'text/x-scala': 'scala',
        'text/x-sql': 'sql',
        'text/x-shellscript': 'shell',
        'text/x-powershell': 'powershell',
        'application/x-yaml': 'yaml',
        'application/json': 'json',
        'application/xml': 'xml',
        'text/markdown': 'markdown',
        'application/toml': 'ini',
        'text/x-config': 'ini',
        'text/x-lua': 'lua',
        'text/x-perl': 'perl',
        'text/x-dart': 'dart',
        'text/x-r': 'r',
        'text/x-clojure': 'clojure',
        'text/x-fsharp': 'fsharp',
        'application/graphql': 'graphql',
        'text/x-vue': 'html',
        'text/x-svelte': 'html',
        'text/x-arduino': 'c',
        'text/x-elixir': 'elixir',
        'text/x-erlang': 'erlang',
        'text/x-haskell': 'haskell',
        'text/x-groovy': 'groovy',
        'text/x-vb': 'vb',
        'text/x-prisma': 'plaintext',
        'text/x-dockerfile': 'dockerfile',
        'text/x-vim': 'vim',
        'text/x-coffeescript': 'coffeescript',
        'text/x-protobuf': 'protobuf',
        'text/x-handlebars': 'handlebars',
        'text/x-pug': 'pug',
        'text/x-stylus': 'stylus',
        'text/x-ocaml': 'ocaml',
        'text/x-pascal': 'pascal',
        'text/x-asm': 'asm',
        'text/x-batch': 'batch',
        'text/x-makefile': 'makefile',
        'text/x-cmake': 'cmake'
    };
    return languagesByMimeType[getMimeType(filename)] || 'plaintext';
}

export function isTextFile(filename) {
    const mimeType = getMimeType(filename);
    return mimeType.startsWith('text/') || [
        'application/json',
        'application/javascript',
        'application/typescript',
        'application/xml',
        'application/x-yaml',
        'application/toml',
        'application/graphql',
        'application/x-httpd-php'
    ].includes(mimeType);
}

export function shouldForceDownload(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    const executableExtensions = ['exe', 'msi', 'app', 'deb', 'rpm', 'dmg', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'scr', 'com', 'pif', 'jar'];
    return executableExtensions.includes(ext) || RAW_IMAGE_EXTENSIONS.includes(ext);
}
