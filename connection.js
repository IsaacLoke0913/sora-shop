// Preview messages are accepted only from the original window at this exact origin.
// For a separate seller hostname, replace location.origin with 'https://admin.example.com'.
// Use the protocol and hostname (and port, if any), with no path or trailing slash.
const previewOrigin = location.origin
