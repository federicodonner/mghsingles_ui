import React, { useState, useEffect, useRef } from "react";
import { toast } from "../utils/toast";
import { useNavigate } from "react-router-dom";
import "./login.css";
import Header from "../header/Header";
import texts from "../data/texts";
import whiteLoader from "../images/whiteLoader.svg";
import { storeInLS, accessAPI } from "../utils/fetchFunctions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";

export default function Login() {
  const [loginLoader, setLoginLoader] = useState(true);

  // Variables used for highlighting the field if there's an error
  const [usernameError, setUsernameError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  const [createNameError, setCreateNameError] = useState(false);
  const [createLastNameError, setCreateLastNameError] = useState(false);
  const [createEmailError, setCreateEmailError] = useState(false);
  const [createPhoneError, setCreatePhoneError] = useState(false);
  const [createPasswordError, setCreatePasswordError] = useState(false);

  const [creatingAccount, setCreatingAccount] = useState(false);

  const loginEmail = useRef(null);
  const loginPassword = useRef(null);
  const createName = useRef(null);
  const createLastName = useRef(null);
  const createEmail = useRef(null);
  const createPhone = useRef(null);
  const createPassword = useRef(null);

  let navigate = useNavigate();

  // When the component loads, verify if the user is loaded
  useEffect(() => {
    accessAPI(
      "GET",
      "player/me",
      null,
      (response) => {
        // If the response is 200, means the user is logged in
        // Navigate to home
        navigate("/home");
      },
      (response) => {
        // If the user is not logged in, turn off the loader
        setLoginLoader(false);
      }
    );
  }, [navigate]);

  // Function for logging in the user
  function loginUser(e) {
    // Prever navigation for form submit
    e.preventDefault();
    // Verifies that the user entered their email and password
    if (!loginEmail.current.value) {
      setUsernameError(true);
    }
    if (!loginPassword.current.value) {
      setPasswordError(true);
    }
    var enteredLoginEmail = loginEmail.current.value;
    if (!loginEmail.current.value || !loginPassword.current.value) {
      return false;
    }
    // Log in by email — the account's only identifier now.
    setLoginLoader(true);
    accessAPI(
      "POST",
      "oauth",
      JSON.stringify({
        email: loginEmail.current.value,
        password: loginPassword.current.value,
      }),
      (response) => {
        // If the login is successful, store the token in LS and navigate
        storeInLS(process.env.REACT_APP_LS_LOGIN_TOKEN, response.token);
        navigate("/home");
      },
      (response) => {
        setLoginLoader(false);
        toast(response.message);
        // The form is unmounted while the loader shows, so the ref is empty
        // until React puts the input back; restore once it exists again.
        // (Writing to the null ref here used to throw, which is why the old
        // alert() never appeared on a failed login.)
        setTimeout(() => {
          if (loginEmail.current)
            loginEmail.current.value = enteredLoginEmail;
        }, 0);
      }
    );
  }

  function createUser(e) {
    // Prevent navigation on form submit
    e.preventDefault();

    // Verifies that the user entered the information
    // Spaces alone are not a name either: they would store "  Pérez".
    if (!createName.current.value.trim()) {
      setCreateNameError(true);
    }
    if (!createLastName.current.value.trim()) {
      setCreateLastNameError(true);
    }
    if (!createEmail.current.value) {
      setCreateEmailError(true);
    }
    // Spaces are not a phone: the API refuses them, with a less useful message.
    if (!createPhone.current.value.trim()) {
      setCreatePhoneError(true);
    }
    if (!createPassword.current.value) {
      setCreatePasswordError(true);
    }

    if (
      !createName.current.value.trim() ||
      !createLastName.current.value.trim() ||
      !createEmail.current.value ||
      !createPhone.current.value.trim() ||
      !createPassword.current.value
    ) {
      return false;
    }
    // Register with name + email + phone + password — no username. The form
    // asks first and last names apart, but the account keeps a single `name`:
    // "Nombres Apellidos", joined by one space.
    var createNameData = createName.current.value;
    var createLastNameData = createLastName.current.value;
    var createEmailData = createEmail.current.value;
    var createPhoneData = createPhone.current.value;
    setLoginLoader(true);
    accessAPI(
      "POST",
      "player",
      JSON.stringify({
        name: `${createNameData.trim()} ${createLastNameData.trim()}`,
        email: createEmailData,
        phone: createPhoneData,
        password: createPassword.current.value,
      }),
      (response) => {
        // If the login is successful, store the token in LS and navigate
        storeInLS(process.env.REACT_APP_LS_LOGIN_TOKEN, response.token);
        navigate("/home");
      },
      (response) => {
        setLoginLoader(false);
        toast(response.message);
        // Restore after React re-mounts the form — same null-ref timing as
        // the login path above.
        setTimeout(() => {
          if (createName.current) createName.current.value = createNameData;
          if (createLastName.current)
            createLastName.current.value = createLastNameData;
          if (createEmail.current) createEmail.current.value = createEmailData;
          if (createPhone.current) createPhone.current.value = createPhoneData;
        }, 0);
      }
    );
  }

  return (
    <div>
      <Header showMenu={false} />
      <div className={loginLoader ? "loginContainer loader" : "loginContainer"}>
        {loginLoader && (
          <div className="loaderContainer">
            <img src={whiteLoader} className="loader" alt="Loading" />
          </div>
        )}
        {!loginLoader && !creatingAccount && (
          <div className="loginForm">
            <div className="fields">
              <form onSubmit={loginUser}>
                <Stack spacing={2}>
                  {/* inputRef, not ref: TextField is a wrapper, and the code
                      below reads .current.value off the actual input. */}
                  <TextField
                    type="email"
                    placeholder={texts.USER_PLACEHOLDER}
                    error={usernameError}
                    onChange={() => setUsernameError(false)}
                    inputRef={loginEmail}
                    fullWidth
                  />
                  <TextField
                    type="password"
                    placeholder={texts.PASSWORD_PLACEHOLDER}
                    error={passwordError}
                    onChange={() => setPasswordError(false)}
                    inputRef={loginPassword}
                    fullWidth
                  />
                  <Button className="login" type="submit" fullWidth>
                    {texts.ENTER}
                  </Button>
                </Stack>
              </form>
            </div>
            {/* Hidden until password recovery exists: the button does nothing.
            <Button variant="text" color="secondary" className="forgot">
              {texts.FORGOT_PASSWORD}
            </Button>
            */}
            <Divider sx={{ my: 2 }} />
            <Button
              variant="outlined"
              color="secondary"
              className="create"
              fullWidth
              onClick={() => setCreatingAccount(true)}
            >
              {texts.CREATE_ACCOUNT}
            </Button>
          </div>
        )}
        {!loginLoader && creatingAccount && (
          <div className="loginForm">
            <div className="fields">
              <form onSubmit={createUser}>
                <Stack spacing={2}>
                  <TextField
                    type="text"
                    placeholder={texts.CREATE_NAME}
                    error={createNameError}
                    onChange={() => setCreateNameError(false)}
                    inputRef={createName}
                    fullWidth
                  />
                  <TextField
                    type="text"
                    placeholder={texts.CREATE_LASTNAME}
                    error={createLastNameError}
                    onChange={() => setCreateLastNameError(false)}
                    inputRef={createLastName}
                    fullWidth
                  />
                  <TextField
                    type="text"
                    placeholder={texts.CREATE_EMAIL}
                    error={createEmailError}
                    onChange={() => setCreateEmailError(false)}
                    inputRef={createEmail}
                    fullWidth
                  />
                  <TextField
                    type="tel"
                    placeholder={texts.CREATE_PHONE}
                    error={createPhoneError}
                    onChange={() => setCreatePhoneError(false)}
                    inputRef={createPhone}
                    fullWidth
                  />
                  <TextField
                    type="password"
                    placeholder={texts.CREATE_PASSWORD}
                    error={createPasswordError}
                    onChange={() => setCreatePasswordError(false)}
                    inputRef={createPassword}
                    fullWidth
                  />
                  <Button className="register" type="submit" fullWidth>
                    {texts.CREATE_ACCOUNT}
                  </Button>
                </Stack>
              </form>
              <Divider sx={{ my: 2 }} />
              <Button
                variant="outlined"
                color="secondary"
                className="register"
                fullWidth
                onClick={() => setCreatingAccount(false)}
              >
                {texts.CANCEL}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
