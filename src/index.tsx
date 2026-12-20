import { CardStyleInterpolators, createStackNavigator } from '@react-navigation/stack';
import React, { memo } from 'react'

import createRouter from './router'
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const RootStack = createStackNavigator();

const router = createRouter();

function RootFix() {
  return <RootStack.Navigator
    initialRouteName={'MainScreen'}
    screenOptions={{
      headerShown: false,
    }}>
    <RootStack.Screen
      name={'MainScreen'}
      component={router}
      options={{
        cardStyleInterpolator:
          CardStyleInterpolators.forVerticalIOS,
      }}
    />
  </RootStack.Navigator>
}


const MiniApp = () => {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootFix />
      </NavigationContainer>
    </SafeAreaProvider>
  );
};


export default memo(MiniApp);

