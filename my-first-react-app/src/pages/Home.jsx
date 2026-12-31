import { useState } from 'react';
import UserForm from '../components/UserForm.jsx';
import UserList from '../components/UserList.jsx';
import {useRoles, roles} from '../hooks/useRoles.js';
function Home() {
  const {role, setRole} = useRoles();

  // #spread operator(...) in React works the same way conditions work in JavaScript.
  const addUser = (name) => {
    const newUser = { id: users.length + 1, name };
    setUsers([...users, newUser]);
  };

  return (
    
    <div>
      <h1>User Management</h1>
      <label>
      Ενεργός ρόλος:{' '}
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        {Object.entries(roles).map(([key, name]) => (
          <option key={key} value={key}>{name}</option>
        ))}
      </select>
    </label>
    </div>
    
  );
}

export default Home;