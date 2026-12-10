import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

export default function PrivacyScreen() {
  const router = useRouter();

  const [conversationHistoryEnabled, setConversationHistoryEnabled] =
    useState(true);

  const [analyticsFeedbackEnabled, setAnalyticsFeedbackEnabled] =
    useState(true);

  const [message, setMessage] = useState('');

  const handleDeleteConversationHistory = () => {
    setMessage(
      'Demo conversation deletion request completed locally.'
    );
  };

  const handleRequestAccountDeletion = () => {
    setMessage(
      'Demo account deletion request created. Real deletion will require backend confirmation.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#98A2B3"
            />

            <Text style={styles.backText}>
              Profile
            </Text>
          </Pressable>

          <View style={styles.header}>
            <View style={styles.privacyIcon}>
              <Ionicons
                name="lock-closed-outline"
                size={25}
                color="#7EA1FF"
              />
            </View>

            <Text style={styles.title}>
              Privacy
            </Text>

            <Text style={styles.subtitle}>
              Control how optional data is stored and used.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            Data preferences
          </Text>

          <View style={styles.card}>
            <SwitchRow
              icon="chatbubbles-outline"
              title="Conversation history"
              description="Allow the application to retain financial assistant conversation history."
              value={conversationHistoryEnabled}
              onValueChange={setConversationHistoryEnabled}
            />

            <Divider />

            <SwitchRow
              icon="analytics-outline"
              title="AI feedback"
              description="Allow category corrections and alert feedback to be used for model evaluation."
              value={analyticsFeedbackEnabled}
              onValueChange={setAnalyticsFeedbackEnabled}
            />
          </View>

          <Text style={styles.sectionTitle}>
            Data used by the prototype
          </Text>

          <View style={styles.card}>
            <DataRow
              icon="person-outline"
              title="Profile data"
              description="Demo identity and user preferences"
            />

            <Divider />

            <DataRow
              icon="card-outline"
              title="Transaction data"
              description="Synthetic transactions and account balances"
            />

            <Divider />

            <DataRow
              icon="sparkles-outline"
              title="AI analysis"
              description="Classification, anomaly and forecast results"
            />
          </View>

          <Text style={styles.sectionTitle}>
            Data controls
          </Text>

          <View style={styles.actionsCard}>
            <Pressable
              style={styles.actionButton}
              onPress={handleDeleteConversationHistory}
            >
              <Ionicons
                name="trash-outline"
                size={19}
                color="#7EA1FF"
              />

              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>
                  Delete conversation history
                </Text>

                <Text style={styles.actionDescription}>
                  Remove stored financial assistant conversations.
                </Text>
              </View>
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.dangerAction}
              onPress={handleRequestAccountDeletion}
            >
              <Ionicons
                name="person-remove-outline"
                size={19}
                color="#F97066"
              />

              <View style={styles.actionContent}>
                <Text style={styles.dangerTitle}>
                  Request account deletion
                </Text>

                <Text style={styles.actionDescription}>
                  Start the process of deleting the test account
                  and associated optional data.
                </Text>
              </View>
            </Pressable>
          </View>

          {message ? (
            <View style={styles.messageCard}>
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color="#4ADE80"
              />

              <Text style={styles.messageText}>
                {message}
              </Text>
            </View>
          ) : null}

          <View style={styles.infoCard}>
            <Ionicons
              name="shield-checkmark-outline"
              size={19}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              The diploma prototype uses synthetic data only.
              Real privacy operations will later be implemented
              through controlled backend endpoints and documented
              retention rules.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SwitchRow({
  icon,
  title,
  description,
  value,
  onValueChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.rowTitle}>
          {title}
        </Text>

        <Text style={styles.rowDescription}>
          {description}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: '#344054',
          true: '#5B8CFF',
        }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function DataRow({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.rowTitle}>
          {title}
        </Text>

        <Text style={styles.rowDescription}>
          {description}
        </Text>
      </View>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F17',
  },

  scrollContent: {
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 40,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 28,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 14,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  privacyIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 7,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 30,
  },

  row: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
  },

  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  rowContent: {
    flex: 1,
    paddingRight: 10,
  },

  rowTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  rowDescription: {
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  actionsCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 20,
  },

  actionButton: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  dangerAction: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  actionContent: {
    flex: 1,
  },

  actionTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  dangerTitle: {
    color: '#F97066',
    fontSize: 13,
    fontWeight: '700',
  },

  actionDescription: {
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  messageCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#102219',
    borderWidth: 1,
    borderColor: '#1F4634',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },

  messageText: {
    flex: 1,
    color: '#A6F4C5',
    fontSize: 10,
    lineHeight: 16,
  },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#111B31',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 14,
    padding: 14,
  },

  infoText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
  },
});