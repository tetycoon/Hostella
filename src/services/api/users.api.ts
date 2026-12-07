import type { UserService } from '../contracts';
import { get, post, put } from './http';

export const usersApi: UserService = {
  list: (query) => get('/users', query),
  employees: () => get('/users/employees'),
  create: (input) => post('/users', input),
  update: (id, input) => put(`/users/${id}`, input),
};
