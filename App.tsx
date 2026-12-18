import { StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Login } from './src/feature/autentikasi/ui/Login';
import { DialogHost } from './src/shared/ui/AppAlert';
import { ThemeProvider, useTheme } from './src/shared/ui/ThemeProvider';

function AppContent() {
  const { colors } = useTheme();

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

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
