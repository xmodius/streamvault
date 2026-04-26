import simpleRestProvider from 'ra-data-simple-rest';
import { fetchUtils, DataProvider } from 'react-admin';

const API_URL = '/api/admin';

const httpClient = (url: string, options: fetchUtils.Options = {}) => {
  const token = localStorage.getItem('sv_admin_token');
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetchUtils.fetchJson(url, { ...options, headers });
};

const baseProvider = simpleRestProvider(API_URL, httpClient);

// Wrap the base provider to handle our API's specific behaviors
const dataProvider: DataProvider = {
  ...baseProvider,

  // Override getList to handle filter serialization
  getList: (resource, params) => {
    return baseProvider.getList(resource, params);
  },

  // Override getMany to use the id filter approach
  getMany: async (resource, params) => {
    // Our API supports ?id=uuid1&id=uuid2 for batch fetching
    const query = params.ids.map(id => `id=${id}`).join('&');
    const url = `${API_URL}/${resource}?${query}&_start=0&_end=${params.ids.length}`;
    const { json } = await httpClient(url);
    return { data: json };
  },
};

export default dataProvider;
