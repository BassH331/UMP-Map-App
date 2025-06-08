import * as React from "react";
import { StyleSheet, View, Text, Image, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const LoginPage = () => {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");

  return (
    <SafeAreaView style={styles.loginPage}>
      <View style={[styles.rectangleView, styles.loginLayout]} />
      <View style={[styles.bg1Parent, styles.bg1Layout]}>
        <Image style={[styles.bg1Icon, styles.bg1Layout]} resizeMode="cover" source={require("../assets/bg 1.png")} />
        <Image
          style={styles.mpumalangaUniversity2Icon}
          resizeMode="cover"
          source={require("../assets/Mpumalanga-University 2.png")}
        />
      </View>
      <Text style={[styles.campusNavApp, styles.textFlexBox]}>Campus Nav-App</Text>
      <View style={[styles.textField, styles.textLayout]}>
        <View style={[styles.inputroot, styles.inputrootSpaceBlock]}>
          <View style={styles.inputwrapper}>
            <Text style={[styles.label, styles.labelTypo]}>Username/Email</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter your username or email"
              placeholderTextColor="rgba(0, 0, 0, 0.6)"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          </View>
        </View>
      </View>
      <View style={[styles.textField1, styles.textLayout]}>
        <View style={[styles.inputroot, styles.inputrootSpaceBlock]}>
          <View style={styles.inputwrapper}>
            <Text style={[styles.label, styles.labelTypo]}>Password</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter your password"
              placeholderTextColor="rgba(0, 0, 0, 0.6)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>
        </View>
      </View>
      <Pressable style={[styles.button, styles.buttonFlexBox]} onPress={() => {}}>
        <View style={[styles.stateLayer, styles.buttonFlexBox]}>
          <Text style={[styles.labelText, styles.labelTextTypo]}>Login</Text>
        </View>
      </Pressable>
      <Pressable style={styles.google1} onPress={() => {}}>
        <Image style={styles.icon3} resizeMode="cover" source={require("../assets/google 1.png")} />
      </Pressable>
      <Text style={[styles.signInWith, styles.labelTextTypo]}>Sign in with</Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loginLayout: {
    height: 10,
    position: "absolute",
  },
  textFlexBox: {
    textAlign: "left",
    position: "absolute",
  },
  bg1Layout: {
    height: 116,
    width: 174,
    position: "absolute",
  },
  textLayout: {
    width: 363,
    left: 32,
    alignItems: "center",
    borderRadius: 8,
    position: "absolute",
  },
  inputrootSpaceBlock: {
    paddingHorizontal: 14,
    alignSelf: "stretch",
  },
  labelTypo: {
    fontFamily: "Roboto-Regular",
    textAlign: "left",
  },
  buttonFlexBox: {
    justifyContent: "center",
    alignItems: "center",
  },
  labelTextTypo: {
    textAlign: "center",
    fontFamily: "Roboto-Medium",
    fontWeight: "500",
    lineHeight: 20,
    letterSpacing: 0,
    fontSize: 14,
  },
  rectangleView: {
    top: 905,
    left: 173,
    borderRadius: 20,
    backgroundColor: "#000",
    width: 82,
  },
  bg1Icon: {
    top: 0,
    left: 0,
    borderRadius: 158,
  },
  mpumalangaUniversity2Icon: {
    top: 37,
    left: 51,
    borderRadius: 26,
    width: 71,
    height: 42,
    position: "absolute",
  },
  bg1Parent: {
    top: 91,
    left: 127,
  },
  campusNavApp: {
    top: 221,
    left: 123,
    fontSize: 24,
    fontFamily: "MarcellusSC-Regular",
    width: 204,
    height: 29,
    color: "#ff5700",
  },
  label: {
    fontSize: 16,
    lineHeight: 23,
    color: "rgba(0, 0, 0, 0.6)",
  },
  inputwrapper: {
    flexDirection: "column",
    alignItems: "flex-start",
    overflow: "hidden",
    flex: 1,
  },
  inputroot: {
    borderColor: "#ff5700",
    borderWidth: 1,
    paddingVertical: 9,
    flexDirection: "column",
    alignItems: "flex-start",
    borderRadius: 8,
    paddingHorizontal: 14,
    borderStyle: "solid",
  },
  textInput: {
    alignSelf: "stretch",
    fontSize: 16,
    lineHeight: 23,
    color: "#000",
    fontFamily: "Roboto-Regular",
    marginTop: 8,
    paddingVertical: 8,
  },
  textField: {
    top: 363,
    alignItems: "center",
  },
  textField1: {
    top: 463,
    alignItems: "center",
  },
  labelText: {
    color: "#fff",
  },
  stateLayer: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    flexDirection: "row",
    alignSelf: "stretch",
    flex: 1,
  },
  button: {
    top: 536,
    left: 171,
    borderRadius: 100,
    backgroundColor: "#ff7127",
    height: 40,
    position: "absolute",
    overflow: "hidden",
  },
  icon3: {
    height: "100%",
    width: "100%",
  },
  google1: {
    left: 189,
    top: 761,
    width: 49,
    height: 49,
    position: "absolute",
  },
  signInWith: {
    top: 727,
    left: 146,
    display: "flex",
    width: 134,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    color: "#ff5700",
    position: "absolute",
  },
  loginPage: {
    borderRadius: 60,
    borderColor: "#000",
    borderWidth: 6,
    height: 926,
    overflow: "hidden",
    width: "100%",
    flex: 1,
    borderStyle: "solid",
    backgroundColor: "#fff",
  },
});

export default LoginPage;