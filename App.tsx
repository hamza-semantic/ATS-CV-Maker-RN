import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TestScreen } from './src/screens/TestScreen';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <TestScreen />
    </SafeAreaProvider>
  );
}

export default App;
