#!/bin/sh
set -eu
cd "$(dirname "$0")"
export NODEJS_VERSION=24
export HOSTNAME="${IP:-${HOST:?Adresse Alwaysdata requise}}"
set -a
. ./alwaysdata.env
set +a
exec node server.js
