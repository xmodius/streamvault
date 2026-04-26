#!/bin/sh

# Make sure directory exists
mkdir -p /backups

# Generate backup filename
BACKUP_FILE="/backups/streaming_db_$(date +%Y%m%d_%H%M%S).sql.gz"

echo "Starting database backup to $BACKUP_FILE..."

# Run pg_dump and compress
PGPASSWORD=$POSTGRES_PASSWORD pg_dump -h db -U $POSTGRES_USER -d $POSTGRES_DB | gzip > $BACKUP_FILE

# Delete backups older than 7 days
find /backups -type f -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed successfully."
