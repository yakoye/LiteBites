process.env.FORCE_AUTHN_INNERAPI_DOMAIN =
  process.env.FORCE_AUTHN_INNERAPI_DOMAIN || 'http://127.0.0.1:3000';
process.env.FORCE_FRAMEWORK_DISABLE_DATAPASS =
  process.env.FORCE_FRAMEWORK_DISABLE_DATAPASS || 'true';

require('../dist/server/main.js');
