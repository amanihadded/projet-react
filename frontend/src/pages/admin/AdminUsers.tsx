import { useEffect, useState } from 'react';
import { adminApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import type { User } from '../../types';
import { Spinner } from '../../components/ui';
import { formatDate } from '../../utils/format';

export default function AdminUsers() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .users()
      .then(setUsers)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <>
      <div className="page-title">
        <h1>Utilisateurs</h1>
      </div>
      {error && <div className="alert">{error}</div>}
      <div className="card">
        {!users ? (
          <Spinner />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Inscription</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="row">
                        <span className="avatar" style={{ width: 34, height: 34, fontSize: 14 }}>
                          {u.name[0]?.toUpperCase()}
                        </span>
                        {u.name}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`status ${u.role === 'admin' ? 'status--shipped' : 'status--paid'}`}>{u.role}</span>
                    </td>
                    <td>{u.createdAt ? formatDate(u.createdAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
