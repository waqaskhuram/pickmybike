import { login } from "./actions";
import styles from "./login.module.css";

const errors: Record<string, string> = {
  invalid_credentials: "The email or password is incorrect.",
  unauthorized: "This account does not have CRM administrator access.",
  missing_fields: "Enter both your email and password.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error ? errors[params.error] : undefined;

  return (
    <main className={styles.shell}>
      <section className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.mark}>PMB</span>
          <span>Pick My Bike CRM</span>
        </div>
        <div>
          <p className={styles.kicker}>Administrator access</p>
          <h1>Welcome back</h1>
          <p className={styles.copy}>
            Sign in with your authorised CRM administrator account.
          </p>
        </div>

        {errorMessage ? (
          <p className={styles.error} role="alert">
            {errorMessage}
          </p>
        ) : null}

        <form action={login} className={styles.form}>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit">Sign in securely</button>
        </form>
      </section>
    </main>
  );
}
