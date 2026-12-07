type MockUserRole = 'BUYER' | 'SELLER' | 'ADMIN';

export const mockUsers: ReadonlyArray<{
  id: number;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: MockUserRole;
}> = [
  {
    id: 1,
    email: 'kupac@marketlink.test',
    password: 'Kupac123!',
    firstName: 'Ivan',
    lastName: 'Horvat',
    role: 'BUYER',
  },
  {
    id: 2,
    email: 'prodavac@marketlink.test',
    password: 'Prodavac123!',
    firstName: 'Marko',
    lastName: 'Kovac',
    role: 'SELLER',
  },
  {
    id: 3,
    email: 'admin@marketlink.test',
    password: 'Admin123!',
    firstName: 'Ana',
    lastName: 'Administrator',
    role: 'ADMIN',
  },
];
