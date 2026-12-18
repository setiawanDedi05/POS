import { StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Login } from './src/feature/autentikasi/ui/Login';
import { DialogHost } from './src/shared/ui/AppAlert';
import { colors } from './src/shared/ui/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <Login />
      </SafeAreaView>
      <DialogHost />
    </SafeAreaProvider>
  );
}
