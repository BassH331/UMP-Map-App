   import { TouchableOpacity, Image } from 'react-native';
   import { useNavigation } from '@react-navigation/native';

   export default function CustomMenuIcon(){
     const navigation = useNavigation();

     return (
       <TouchableOpacity onPress={() => navigation.toggleDrawer()}>
         <Image
           source={require('../assets/menu.png')} // Replace with your icon path
           resizeMode="contain"
           style={{ width: 27, height: 27 ,left: 22, bottom: 5}}
         />
       </TouchableOpacity>
     );
   }