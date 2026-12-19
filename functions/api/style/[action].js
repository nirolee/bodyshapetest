import { styleRequest } from '../../../server/paid-api.js';

export function onRequest({ request, env }) {
  return styleRequest(request, env);
}
