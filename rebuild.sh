#!/bin/sh

# source files for nvm
. ~/.bashrc

# node versions
node -v
npm -v

# install dependencies
#npm install --cache ~/.npm/_cacache 

# rebuild app
CI=true SHOPIFY_API_KEY=bf4f0e38687134911b36751d37e1c6e0 SHOPIFY_API_SECRET=96fd4beafc7cbcc52842162909d8171d npm run build

# make dist assets accessible to public
find $(pwd)/build/client -type d -exec chmod 775 {} \;

# reload the process
pm2 reload seshproducts_remix  --update-env
