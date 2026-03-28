const originalFetch = window.fetch;

window.fetch = async (...args) => {
  let [resource, config] = args;

  if (typeof resource === 'string' && resource.startsWith('/api')) {
    const token = localStorage.getItem('auth_token');

    if (token) {
      config = config || {};
      const existingHeaders = new Headers(config.headers as HeadersInit | undefined);
      existingHeaders.set('Authorization', `Bearer ${token}`);
      config = { ...config, headers: existingHeaders };
    }
  }

  return originalFetch(resource, config);
};

export {};
