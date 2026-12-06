# Static site: nginx serving the files as-is. Runs as non-root on port 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css /usr/share/nginx/html/
COPY js /usr/share/nginx/html/js
COPY tracks /usr/share/nginx/html/tracks
