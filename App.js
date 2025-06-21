import RootStack from './navigation/app_nav';
import MyDrawer from './navigation/drawer_nav';
import { NavigationContainer } from '@react-navigation/native';

export default function App() {
  return (
    <NavigationContainer>
      <RootStack/>
    </NavigationContainer>
  );
}


