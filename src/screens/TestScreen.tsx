import { StyleSheet, Text, View } from 'react-native';

export function TestScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.text}>Welcome</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
  },
  text: {
    color: '#f8fafc',
    fontSize: 32,
    fontWeight: '700',
  },
});