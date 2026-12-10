
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Gamepad2, UserPlus } from "lucide-react";
import axios from "axios";

import { registerUser } from "../api/auth";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await registerUser(form);

      navigate("/login");

    } catch (err: unknown) {

      if (axios.isAxiosError(err)) {
        const data: unknown = err.response?.data;

        if (data && typeof data === "object") {
          const messages = Object.values(data)
            .flatMap((value) =>
              Array.isArray(value) ? value : [value]
            )
            .filter(
              (message): message is string =>
                typeof message === "string"
            );

          setError(
            messages.join(" ") || "Registration failed."
          );
        } else {
          setError("Unable to connect to server.");
        }

      } else {
        setError("Something went wrong. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      <div className="auth-card">

        <Link to="/" className="auth-brand">
          <Gamepad2 size={32} />
          PlaySphere
        </Link>

        <h1>Create Account</h1>

        <p className="auth-description">
          Join PlaySphere and start playing!
        </p>

        <form onSubmit={handleRegister}>

          <label>Username</label>

          <input
            type="text"
            name="username"
            placeholder="Choose username"
            value={form.username}
            onChange={handleChange}
            required
          />

          <label>Email</label>

          <input
            type="email"
            name="email"
            placeholder="Enter email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            placeholder="Create password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <label>Confirm Password</label>

          <input
            type="password"
            name="confirm_password"
            placeholder="Confirm password"
            value={form.confirm_password}
            onChange={handleChange}
            required
          />

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create Account"}

            <UserPlus size={18} />
          </button>

        </form>

        <p className="auth-footer">
          Already registered?

          <Link to="/login"> Login</Link>
        </p>

      </div>

    </div>
  );
}

export default Register;
