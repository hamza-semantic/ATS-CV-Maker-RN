import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OcrScreen } from './src/screens/OcrScreen';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <OcrScreen />
    </SafeAreaProvider>
  );
}

export default App;
