import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  ApiError,
  registerUser,
} from '../../services/api';

export default function SignUpScreen() {
  const router = useRouter();

  const [firstName, setFirstName] =
    useState('');

  const [lastName, setLastName] =
    useState('');

  const [email, setEmail] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState('');

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [
    acceptedTerms,
    setAcceptedTerms,
  ] = useState(false);

  const [
    firstNameError,
    setFirstNameError,
  ] = useState('');

  const [
    lastNameError,
    setLastNameError,
  ] = useState('');

  const [
    emailError,
    setEmailError,
  ] = useState('');

  const [
    passwordError,
    setPasswordError,
  ] = useState('');

  const [
    confirmPasswordError,
    setConfirmPasswordError,
  ] = useState('');

  const [
    termsError,
    setTermsError,
  ] = useState('');

  const [
    formMessage,
    setFormMessage,
  ] = useState('');

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const validateFirstName = (
    value: string
  ) => {
    const normalized = value.trim();

    if (!normalized) {
      setFirstNameError(
        'First name is required.'
      );

      return false;
    }

    if (normalized.length < 2) {
      setFirstNameError(
        'First name must contain at least 2 characters.'
      );

      return false;
    }

    setFirstNameError('');

    return true;
  };

  const validateLastName = (
    value: string
  ) => {
    const normalized = value.trim();

    if (!normalized) {
      setLastNameError(
        'Last name is required.'
      );

      return false;
    }

    if (normalized.length < 2) {
      setLastNameError(
        'Last name must contain at least 2 characters.'
      );

      return false;
    }

    setLastNameError('');

    return true;
  };

  const validateEmail = (
    value: string
  ) => {
    const normalized =
      value.trim().toLowerCase();

    if (!normalized) {
      setEmailError(
        'Email address is required.'
      );

      return false;
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(normalized)
    ) {
      setEmailError(
        'Enter a valid email address.'
      );

      return false;
    }

    setEmailError('');

    return true;
  };

  const validatePassword = (
    value: string
  ) => {
    if (!value) {
      setPasswordError(
        'Password is required.'
      );

      return false;
    }

    if (value.length < 12) {
      setPasswordError(
        'Password must contain at least 12 characters.'
      );

      return false;
    }

    if (value.length > 128) {
      setPasswordError(
        'Password must not exceed 128 characters.'
      );

      return false;
    }

    setPasswordError('');

    return true;
  };

  const validateConfirmPassword = (
    value: string
  ) => {
    if (!value) {
      setConfirmPasswordError(
        'Confirm your password.'
      );

      return false;
    }

    if (value !== password) {
      setConfirmPasswordError(
        'Passwords do not match.'
      );

      return false;
    }

    setConfirmPasswordError('');

    return true;
  };

  const validateTerms = () => {
    if (!acceptedTerms) {
      setTermsError(
        'You must accept the terms to create an account.'
      );

      return false;
    }

    setTermsError('');

    return true;
  };

  const handleCreateAccount =
    async () => {
      if (submitting) {
        return;
      }

      setFormMessage('');

      const firstNameValid =
        validateFirstName(firstName);

      const lastNameValid =
        validateLastName(lastName);

      const emailValid =
        validateEmail(email);

      const passwordValid =
        validatePassword(password);

      const confirmPasswordValid =
        validateConfirmPassword(
          confirmPassword
        );

      const termsValid =
        validateTerms();

      if (
        !firstNameValid ||
        !lastNameValid ||
        !emailValid ||
        !passwordValid ||
        !confirmPasswordValid ||
        !termsValid
      ) {
        return;
      }

      setSubmitting(true);

      try {
        const response =
          await registerUser({
            first_name:
              firstName.trim(),
            last_name:
              lastName.trim(),
            email: email
              .trim()
              .toLowerCase(),
            password,
            accepted_terms: true,
          });

        router.replace({
          pathname:
            '/(auth)/sign-in',
          params: {
            registered: 'true',
            email:
              response.user.email,
          },
        });
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.status === 409) {
            setEmailError(
              'An account with this email already exists.'
            );

            setFormMessage(
              'This email address is already registered.'
            );
          } else if (
            error.status === 422
          ) {
            setFormMessage(
              error.message ||
                'Some registration details are invalid.'
            );
          } else {
            setFormMessage(
              error.message ||
                'Unable to create the account.'
            );
          }
        } else if (
          error instanceof TypeError
        ) {
          setFormMessage(
            'Unable to connect to the server. Make sure the FastAPI backend is running.'
          );
        } else {
          setFormMessage(
            'An unexpected error occurred.'
          );
        }
      } finally {
        setSubmitting(false);
      }
    };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <ScrollView
          contentContainerStyle={
            styles.scrollContent
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={
            false
          }
        >
          <View style={styles.container}>
            <Pressable
              style={styles.backButton}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/')
              }
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color="#98A2B3"
              />

              <Text
                style={styles.backText}
              >
                Back
              </Text>
            </Pressable>

            <View style={styles.header}>
              <View
                style={styles.logoContainer}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={30}
                  color="#B2CCFF"
                />
              </View>

              <Text style={styles.title}>
                Create Account
              </Text>

              <Text
                style={styles.subtitle}
              >
                Create your AI Banking
                account and start exploring
                your financial data.
              </Text>
            </View>

            <View style={styles.form}>
              <View
                style={styles.nameRow}
              >
                <View
                  style={styles.nameColumn}
                >
                  <Text
                    style={
                      styles.inputLabel
                    }
                  >
                    First Name
                  </Text>

                  <TextInput
                    style={[
                      styles.input,
                      firstNameError
                        ? styles.inputError
                        : null,
                    ]}
                    value={firstName}
                    onChangeText={(
                      value
                    ) => {
                      setFirstName(
                        value
                      );

                      if (
                        firstNameError
                      ) {
                        validateFirstName(
                          value
                        );
                      }
                    }}
                    placeholder="Demo"
                    placeholderTextColor="#475467"
                    autoCapitalize="words"
                    editable={!submitting}
                    selectionColor="#5B8CFF"
                  />

                  {firstNameError ? (
                    <Text
                      style={
                        styles.errorText
                      }
                    >
                      {firstNameError}
                    </Text>
                  ) : null}
                </View>

                <View
                  style={styles.nameColumn}
                >
                  <Text
                    style={
                      styles.inputLabel
                    }
                  >
                    Last Name
                  </Text>

                  <TextInput
                    style={[
                      styles.input,
                      lastNameError
                        ? styles.inputError
                        : null,
                    ]}
                    value={lastName}
                    onChangeText={(
                      value
                    ) => {
                      setLastName(
                        value
                      );

                      if (
                        lastNameError
                      ) {
                        validateLastName(
                          value
                        );
                      }
                    }}
                    placeholder="User"
                    placeholderTextColor="#475467"
                    autoCapitalize="words"
                    editable={!submitting}
                    selectionColor="#5B8CFF"
                  />

                  {lastNameError ? (
                    <Text
                      style={
                        styles.errorText
                      }
                    >
                      {lastNameError}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View
                style={
                  styles.inputGroup
                }
              >
                <Text
                  style={styles.inputLabel}
                >
                  Email
                </Text>

                <TextInput
                  style={[
                    styles.input,
                    emailError
                      ? styles.inputError
                      : null,
                  ]}
                  value={email}
                  onChangeText={(
                    value
                  ) => {
                    setEmail(value);

                    if (emailError) {
                      validateEmail(
                        value
                      );
                    }
                  }}
                  placeholder="student@example.com"
                  placeholderTextColor="#475467"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!submitting}
                  selectionColor="#5B8CFF"
                />

                {emailError ? (
                  <Text
                    style={
                      styles.errorText
                    }
                  >
                    {emailError}
                  </Text>
                ) : null}
              </View>

              <View
                style={
                  styles.inputGroup
                }
              >
                <Text
                  style={styles.inputLabel}
                >
                  Password
                </Text>

                <View
                  style={[
                    styles.passwordContainer,
                    passwordError
                      ? styles.inputError
                      : null,
                  ]}
                >
                  <TextInput
                    style={
                      styles.passwordInput
                    }
                    value={password}
                    onChangeText={(
                      value
                    ) => {
                      setPassword(
                        value
                      );

                      if (
                        passwordError
                      ) {
                        validatePassword(
                          value
                        );
                      }

                      if (
                        confirmPassword
                      ) {
                        if (
                          confirmPassword !==
                          value
                        ) {
                          setConfirmPasswordError(
                            'Passwords do not match.'
                          );
                        } else {
                          setConfirmPasswordError(
                            ''
                          );
                        }
                      }
                    }}
                    placeholder="Minimum 12 characters"
                    placeholderTextColor="#475467"
                    secureTextEntry={
                      !showPassword
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!submitting}
                    selectionColor="#5B8CFF"
                  />

                  <Pressable
                    style={
                      styles.passwordButton
                    }
                    onPress={() =>
                      setShowPassword(
                        (current) =>
                          !current
                      )
                    }
                  >
                    <Ionicons
                      name={
                        showPassword
                          ? 'eye-off-outline'
                          : 'eye-outline'
                      }
                      size={20}
                      color="#98A2B3"
                    />
                  </Pressable>
                </View>

                {passwordError ? (
                  <Text
                    style={
                      styles.errorText
                    }
                  >
                    {passwordError}
                  </Text>
                ) : (
                  <Text
                    style={
                      styles.helperText
                    }
                  >
                    Use at least 12
                    characters.
                  </Text>
                )}
              </View>

              <View
                style={
                  styles.inputGroup
                }
              >
                <Text
                  style={styles.inputLabel}
                >
                  Confirm Password
                </Text>

                <View
                  style={[
                    styles.passwordContainer,
                    confirmPasswordError
                      ? styles.inputError
                      : null,
                  ]}
                >
                  <TextInput
                    style={
                      styles.passwordInput
                    }
                    value={
                      confirmPassword
                    }
                    onChangeText={(
                      value
                    ) => {
                      setConfirmPassword(
                        value
                      );

                      if (
                        confirmPasswordError
                      ) {
                        validateConfirmPassword(
                          value
                        );
                      }
                    }}
                    placeholder="Repeat your password"
                    placeholderTextColor="#475467"
                    secureTextEntry={
                      !showConfirmPassword
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!submitting}
                    selectionColor="#5B8CFF"
                  />

                  <Pressable
                    style={
                      styles.passwordButton
                    }
                    onPress={() =>
                      setShowConfirmPassword(
                        (current) =>
                          !current
                      )
                    }
                  >
                    <Ionicons
                      name={
                        showConfirmPassword
                          ? 'eye-off-outline'
                          : 'eye-outline'
                      }
                      size={20}
                      color="#98A2B3"
                    />
                  </Pressable>
                </View>

                {confirmPasswordError ? (
                  <Text
                    style={
                      styles.errorText
                    }
                  >
                    {
                      confirmPasswordError
                    }
                  </Text>
                ) : null}
              </View>

              <Pressable
                style={styles.termsRow}
                onPress={() => {
                  if (submitting) {
                    return;
                  }

                  const nextValue =
                    !acceptedTerms;

                  setAcceptedTerms(
                    nextValue
                  );

                  if (nextValue) {
                    setTermsError('');
                  }
                }}
              >
                <View
                  style={[
                    styles.checkbox,
                    acceptedTerms &&
                      styles.checkboxChecked,
                  ]}
                >
                  {acceptedTerms ? (
                    <Ionicons
                      name="checkmark"
                      size={16}
                      color="#FFFFFF"
                    />
                  ) : null}
                </View>

                <Text
                  style={styles.termsText}
                >
                  I accept the Terms of
                  Service and Privacy
                  Policy for this
                  educational prototype.
                </Text>
              </Pressable>

              {termsError ? (
                <Text
                  style={
                    styles.termsErrorText
                  }
                >
                  {termsError}
                </Text>
              ) : null}

              {formMessage ? (
                <View
                  style={
                    styles.formMessage
                  }
                >
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color="#F97066"
                  />

                  <Text
                    style={
                      styles.formMessageText
                    }
                  >
                    {formMessage}
                  </Text>
                </View>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed &&
                    !submitting &&
                    styles.buttonPressed,
                  submitting &&
                    styles.buttonDisabled,
                ]}
                disabled={submitting}
                onPress={
                  handleCreateAccount
                }
              >
                <Text
                  style={
                    styles.primaryButtonText
                  }
                >
                  {submitting
                    ? 'Creating Account...'
                    : 'Create Account'}
                </Text>

                {!submitting ? (
                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color="#FFFFFF"
                  />
                ) : null}
              </Pressable>
            </View>

            <View
              style={styles.footer}
            >
              <Text
                style={styles.footerText}
              >
                Already have an account?
              </Text>

              <Pressable
                onPress={() =>
                  router.replace(
                    '/(auth)/sign-in'
                  )
                }
              >
                <Text
                  style={
                    styles.footerLink
                  }
                >
                  Sign In
                </Text>
              </Pressable>
            </View>

            <Text
              style={styles.disclaimer}
            >
              AI Banking is an educational
              prototype. It does not process
              real money or connect to real
              banking infrastructure.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F17',
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 30,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 14,
  },

  header: {
    alignItems: 'center',
    marginBottom: 32,
  },

  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#1C376B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 420,
  },

  form: {
    width: '100%',
  },

  nameRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },

  nameColumn: {
    flex: 1,
  },

  inputGroup: {
    marginBottom: 18,
  },

  inputLabel: {
    color: '#EAECF0',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#344054',
    backgroundColor: '#111827',
    borderRadius: 13,
    color: '#FFFFFF',
    fontSize: 14,
    paddingHorizontal: 15,
  },

  inputError: {
    borderColor: '#F97066',
  },

  passwordContainer: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#344054',
    backgroundColor: '#111827',
    borderRadius: 13,
  },

  passwordInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingHorizontal: 15,
    minHeight: 50,
  },

  passwordButton: {
    width: 48,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  helperText: {
    color: '#667085',
    fontSize: 10,
    marginTop: 6,
  },

  errorText: {
    color: '#F97066',
    fontSize: 10,
    marginTop: 6,
    lineHeight: 15,
  },

  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 2,
  },

  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#475467',
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },

  checkboxChecked: {
    backgroundColor: '#5B8CFF',
    borderColor: '#5B8CFF',
  },

  termsText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 11,
    lineHeight: 18,
  },

  termsErrorText: {
    color: '#F97066',
    fontSize: 10,
    marginTop: 7,
  },

  formMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 12,
    padding: 12,
    marginTop: 18,
  },

  formMessageText: {
    flex: 1,
    color: '#F97066',
    fontSize: 11,
    lineHeight: 17,
  },

  primaryButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#5B8CFF',
    borderRadius: 14,
    marginTop: 22,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  buttonPressed: {
    opacity: 0.82,
  },

  buttonDisabled: {
    opacity: 0.55,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    marginTop: 26,
  },

  footerText: {
    color: '#667085',
    fontSize: 12,
  },

  footerLink: {
    color: '#7EA1FF',
    fontSize: 12,
    fontWeight: '700',
  },

  disclaimer: {
    color: '#475467',
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 30,
  },
});