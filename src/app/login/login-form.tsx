'use client';

import { signIn } from 'next-auth/react';
import { useState, type FormEvent } from 'react';

export function LoginForm() {
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '');
    const password = String(fields.get('password') ?? '');
    setPending(true);
    setError('');

    try {
      if (registering) {
        const response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: fields.get('name'), email, password }),
        });

        if (!response.ok) {
          const result = await response.json();
          setError(result.error);
          return;
        }

        setRegistering(false);
      }

      const result = await signIn('credentials', { email, password, redirect: false, callbackUrl: '/' });
      if (!result?.ok || result.error) {
        setError(result?.error === 'CredentialsSignin' ? 'Email or password is incorrect.' : 'Could not sign in. Try again.');
        return;
      }
      window.location.assign('/');
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1>{registering ? 'Create an account' : 'Sign in'}</h1>
      <form className="login-form" onSubmit={submit}>
        {registering && (
          <label>
            Name
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={pending} type="submit">
          {pending ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <button
        className="text-button"
        type="button"
        disabled={pending}
        onClick={() => {
          setRegistering(!registering);
          setError('');
        }}
      >
        {registering ? 'Already have an account? Sign in' : 'Create an account'}
      </button>
    </>
  );
}
