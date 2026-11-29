FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security.conf /etc/nginx/security.conf
COPY site/ /usr/share/nginx/html/
