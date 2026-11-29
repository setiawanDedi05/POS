import { StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { s, Home } from './App';

export default function App() {
    return <SafeAreaProvider><StatusBar barStyle="dark-content" /><SafeAreaView style={s.safe}><Home /></SafeAreaView></SafeAreaProvider>;
}
