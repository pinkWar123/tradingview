import { useState } from "react";
import { getCurrentUser, login } from "../../services/auth-service";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<any>(null);

  const handleLogin = async () => {
    await login(username, password);
    const currentUser = await getCurrentUser();
    setUser(currentUser);
  };

  return (
    <div>
      <input placeholder="username" onChange={(e) => setUsername(e.target.value)} />
      <input placeholder="password" type="password" onChange={(e) => setPassword(e.target.value)} />
      <button onClick={handleLogin}>Login</button>
      {user && <pre>{JSON.stringify(user, null, 2)}</pre>}
    </div>
  );
}
