#!/bin/sh
set -eu
cd "$(dirname "$0")"
export NODEJS_VERSION=24
set -a
. ./alwaysdata.env
set +a
exec ./node_modules/.bin/next start --hostname "${IP:?Adresse fournie par Alwaysdata requise}" --port "${PORT:?Port fourni par Alwaysdata requis}"
