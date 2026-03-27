// Intercept all fetch requests to /api to inject the JWT token
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  let [resource, config] = args;

  if (typeof resource === 'string' && resource.startsWith('/api')) {
    const token = localStorage.getItem('auth_token');
    
    if (token) {
      config = config || {};
      config.headers = {
        ...config.headers,
        'Authorization': `Bearer ${token}`
      };
    }
  }

  return originalFetch(resource, config);
};

export {};
