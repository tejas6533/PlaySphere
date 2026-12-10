
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Save,
  User,
  Mail,
  Calendar,
  Gamepad2,
} from "lucide-react";

import { getProfile, updateProfile } from "../api/auth";
import type { User as UserType } from "../types/auth";

import "./ProfileSettings.css";

function ProfileSettings() {
  const navigate = useNavigate();

  const [user, setUser] = useState<UserType | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [bio, setBio] = useState("");

  const [avatar, setAvatar] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const profile = await getProfile();

        if (cancelled) return;

        setUser(profile);
        setUsername(profile.username);
        setEmail(profile.email);
        setFirstName(profile.first_name);
        setLastName(profile.last_name);
        setBio(profile.bio || "");
      } catch {
        if (!cancelled) {
          setError("Unable to load your profile. Please log in again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAvatarChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setAvatar(file);
  };

  const handleSave = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const updatedUser = await updateProfile({
        username,
        email,
        first_name: firstName,
        last_name: lastName,
        bio,
        avatar,
      });

      setUser(updatedUser);
      setAvatar(null);
      setMessage("Profile updated successfully!");
    } catch (err) {
      console.error("Profile update failed:", err);
      setError("Unable to update profile. Check your details and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your profile...
      </div>
    );
  }

  const avatarUrl = user?.avatar
    ? user.avatar.startsWith("http")
      ? user.avatar
      : `http://127.0.0.1:8000${user.avatar}`
    : "";

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button
          type="button"
          className="profile-back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">ACCOUNT</span>
            <h1>Profile & Settings</h1>
            <p>Manage your personal information and profile.</p>
          </div>

          <div className="profile-heading-icon">
            <User size={27} />
          </div>
        </div>
      </header>

      <main className="profile-content">
        <section className="profile-card profile-summary">
          <div className="profile-photo-wrapper">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile"
                className="profile-photo"
              />
            ) : (
              <div className="profile-photo-placeholder">
                {username.charAt(0).toUpperCase() || "P"}
              </div>
            )}
          </div>

          <div className="profile-summary-info">
            <h2>{username || "Player"}</h2>
            <p>{email}</p>
            <span className="profile-member-badge">
              <Gamepad2 size={14} />
              PlaySphere Member
            </span>
          </div>
        </section>

        <section className="profile-card">
          <div className="profile-section-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Update your profile details below.</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="avatar-upload-section">
              <div>
                <h3>Profile Picture</h3>
                <p>Choose an image up to 5 MB.</p>
              </div>

              <label className="avatar-upload-button">
                <Camera size={17} />
                Choose Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  hidden
                />
              </label>
            </div>

            {avatar && (
              <p className="selected-avatar-name">
                Selected: {avatar.name}
              </p>
            )}

            <div className="profile-form-grid">
              <div className="profile-form-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="Enter first name"
                />
              </div>

              <div className="profile-form-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Enter last name"
                />
              </div>

              <div className="profile-form-group">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  placeholder="Enter username"
                />
              </div>

              <div className="profile-form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="Enter email"
                />
              </div>

              <div className="profile-form-group full-width">
                <label htmlFor="bio">About Me</label>
                <textarea
                  id="bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  maxLength={300}
                  rows={4}
                  placeholder="Tell us something about yourself..."
                />
                <span className="bio-count">
                  {bio.length}/300 characters
                </span>
              </div>
            </div>

            {message && (
              <div className="profile-success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-error-message">
                {error}
              </div>
            )}

            <div className="profile-form-actions">
              <button
                type="button"
                className="profile-cancel-button"
                onClick={() => navigate("/dashboard")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="profile-save-button"
                disabled={saving}
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>

        <section className="profile-card account-info-card">
          <div className="profile-section-heading">
            <div>
              <h2>Account Information</h2>
              <p>Your PlaySphere account details.</p>
            </div>
          </div>

          <div className="account-info-row">
            <div className="account-info-icon">
              <Mail size={19} />
            </div>
            <div>
              <span>Email Address</span>
              <strong>{user?.email}</strong>
            </div>
          </div>

          <div className="account-info-row">
            <div className="account-info-icon">
              <Calendar size={19} />
            </div>
            <div>
              <span>Member Since</span>
              <strong>
                {user?.date_joined
                  ? new Date(user.date_joined).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "Not available"}
              </strong>
            </div>
          </div>
        </section>
      </main>

      <footer className="profile-footer">
        © 2026 PlaySphere. Play. Compete. Win.
      </footer>
    </div>
  );
}

export default ProfileSettings;
