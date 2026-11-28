FROM postgres:16-alpine@sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d
RUN apk add --no-cache restic rclone busybox-extras
COPY httpd.conf /etc/httpd.conf
COPY backup.sh /backup.sh
COPY verify-restore.sh /verify-restore.sh
EXPOSE 9100
HEALTHCHECK --interval=1h --timeout=10s --start-period=2h --retries=1 \
    CMD window=$(( ${BACKUP_INTERVAL_SECONDS:-86400} / 60 * 2 )); find /backups -maxdepth 1 -name 'overlab-*.sql.gz' -mmin -$window | grep -q . \
        && { [ -z "${RESTIC_REPOSITORY:-}" ] || find /backups/.state/offsite -mmin -$window 2>/dev/null | grep -q .; } || exit 1
ENTRYPOINT ["/backup.sh"]
