/**
 * Reztra Kiosk — Android self-service ordering (no payment).
 * @format
 */
import './global.css';
import { AppRegistry, LogBox } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';

LogBox.ignoreLogs(['ImageBackground is deprecated']);
AppRegistry.registerComponent(appName, () => App);
