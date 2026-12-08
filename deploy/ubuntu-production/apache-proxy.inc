# Insert before the catch-all. Existing proofs keep their original routes.
ProxyPassMatch ^/((?:qr/(?:ny-sample-a|ny-sample-b|nj-sample-a|chi-sample-a)\.svg)|(?:r/(?:ny-sample-a|ny-sample-b|nj-sample-a|chi-sample-a)(?:/evaluation)?))$ http://127.0.0.1:47832/$1
ProxyPass / http://127.0.0.1:47833/
ProxyPassReverse / http://127.0.0.1:47833/
# Omit QR tokens and query strings from the access log.
SetEnvIf Request_URI "^/r/" booksrez_recipient_path
CustomLog ${APACHE_LOG_DIR}/go-booksrez-access.log "%h %t \"%m %U %H\" %>s %b" env=!booksrez_recipient_path
