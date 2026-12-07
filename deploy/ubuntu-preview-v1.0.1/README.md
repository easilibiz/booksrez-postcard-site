# Ubuntu preview deployment V1.0.1

This directory contains the exact release package deployed to the Ubuntu server for `go.booksrez.com`.

- Service port: `127.0.0.1:47832`
- Systemd unit: `booksrez-preview.service`
- Apache route: `go-booksrez.conf`
- QR destinations: `https://go.booksrez.com/r/<review-code>`
- Release directory: `/srv/booksrez-preview/releases/1.0.1`

The public hostname requires an A record pointing `go` to the Ubuntu server IP. HTTPS can be issued after DNS resolves to the server.
