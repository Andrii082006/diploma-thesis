import { Ionicons } from '@expo/vector-icons';
import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import { useEffect, useState } from 'react';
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
} from '../../services/api';

import {
  signInSession,
} from '../../services/auth-session';

export default function SignInScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    registered?: string;
    email?: string;
  }>();

  const registered =
    params.registered === 'true';

  const registeredEmail =
    Array.isArray(params.email)
      ? params.email[0]
      : params.email;

  const [email, setEmail] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    emailError,
    setEmailError,
  ] = useState('');

  const [
    passwordError,
    setPasswordError,
  ] = useState('');

  const [
    formMessage,
    setFormMessage,
  ] = useState('');

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  useEffect(() => {
    if (
      registered &&
      registeredEmail
    ) {
      setEmail(registeredEmail);
    }
  }, [
    registered,
    registeredEmail,
  ]);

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

    setPasswordError('');

    return true;
  };

  const handleSignIn =
    async () => {
      if (submitting) {
        return;
      }

      setFormMessage('');

      const emailValid =
        validateEmail(email);

      const passwordValid =
        validatePassword(password);

      if (
        !emailValid ||
        !passwordValid
      ) {
        return;
      }

      setSubmitting(true);

      try {
        await signInSession({
          email: email
            .trim()
            .toLowerCase(),
          password,
        });

        router.replace(
          '/(tabs)/home'
        );
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.status === 401) {
            setFormMessage(
              'Invalid email or password.'
            );
          } else if (
            error.status === 403
          ) {
            setFormMessage(
              'This account is not active.'
            );
          } else {
            setFormMessage(
              error.message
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

  const handleForgotPassword =
    () => {
      setFormMessage(
        'Password recovery will be implemented later.'
      );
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
                Welcome Back
              </Text>

              <Text
                style={styles.subtitle}
              >
                Sign in to continue to AI Banking.
              </Text>
            </View>

            {registered ? (
              <View
                style={
                  styles.successMessage
                }
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={19}
                  color="#4ADE80"
                />

                <View
                  style={
                    styles.successContent
                  }
                >
                  <Text
                    style={
                      styles.successTitle
                    }
                  >
                    Account created
                  </Text>

                  <Text
                    style={
                      styles.successText
                    }
                  >
                    Your account was saved
                    successfully. You can sign
                    in now.
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={styles.form}>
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
                <View
                  style={
                    styles.passwordLabelRow
                  }
                >
                  <Text
                    style={
                      styles.inputLabel
                    }
                  >
                    Password
                  </Text>

                  <Pressable
                    onPress={
                      handleForgotPassword
                    }
                  >
                    <Text
                      style={
                        styles.forgotPassword
                      }
                    >
                      Forgot Password?
                    </Text>
                  </Pressable>
                </View>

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
                    }}
                    placeholder="Enter your password"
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
                ) : null}
              </View>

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
                onPress={handleSignIn}
              >
                <Text
                  style={
                    styles.primaryButtonText
                  }
                >
                  {submitting
                    ? 'Signing In...'
                    : 'Sign In'}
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
                Don't have an account?
              </Text>

              <Pressable
                onPress={() =>
                  router.push(
                    '/(auth)/sign-up'
                  )
                }
              >
                <Text
                  style={
                    styles.footerLink
                  }
                >
                  Create Account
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
    marginBottom: 30,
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
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 14,
    marginTop: 9,
  },

  successMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#102219',
    borderWidth: 1,
    borderColor: '#1F4634',
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
  },

  successContent: {
    flex: 1,
  },

  successTitle: {
    color: '#4ADE80',
    fontSize: 13,
    fontWeight: '700',
  },

  successText: {
    color: '#98A2B3',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },

  form: {
    width: '100%',
  },

  inputGroup: {
    marginBottom: 20,
  },

  inputLabel: {
    color: '#EAECF0',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },

  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  forgotPassword: {
    color: '#7EA1FF',
    fontSize: 11,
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
    minHeight: 50,
    color: '#FFFFFF',
    fontSize: 14,
    paddingHorizontal: 15,
  },

  passwordButton: {
    width: 48,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorText: {
    color: '#F97066',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 6,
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
    marginBottom: 18,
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
    marginTop: 4,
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