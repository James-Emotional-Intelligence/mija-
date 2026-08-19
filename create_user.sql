-- SQL Script to create mija_app user for all host mappings (localhost, 127.0.0.1, %)
-- Run this in your MySQL console or client (e.g. Navicat, phpMyAdmin, DBeaver)

CREATE USER IF NOT EXISTS 'mija_app'@'localhost' IDENTIFIED BY 'MatKhauCuaBanRatManh123!';
GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'localhost';

CREATE USER IF NOT EXISTS 'mija_app'@'127.0.0.1' IDENTIFIED BY 'MatKhauCuaBanRatManh123!';
GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'127.0.0.1';

CREATE USER IF NOT EXISTS 'mija_app'@'%' IDENTIFIED BY 'MatKhauCuaBanRatManh123!';
GRANT ALL PRIVILEGES ON mija_db.* TO 'mija_app'@'%';

FLUSH PRIVILEGES;
