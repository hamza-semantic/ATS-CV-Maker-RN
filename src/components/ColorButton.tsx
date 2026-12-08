import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
  } from 'react-native';
  import type {StyleProp, ViewStyle} from 'react-native';
  
  type Props = {
    title: string;
    color: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
  };
  
  // A button with its own background color and a loading spinner
  export function ColorButton({
    title,
    color,
    onPress,
    loading = false,
    disabled = false,
    style,
  }: Props) {
    const off = disabled || loading;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{disabled: off, busy: loading}}
        onPress={onPress}
        disabled={off}
        style={({pressed}) => [
          styles.button,
          {backgroundColor: color},
          pressed && styles.pressed,
          off && styles.off,
          style,
        ]}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.text}>{title}</Text>
        )}
      </Pressable>
    );
  }
  
  const styles = StyleSheet.create({
    button: {
      height: 50,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    pressed: {
      opacity: 0.8,
    },
    off: {
      opacity: 0.6,
    },
    text: {
      color: '#ffffff',
      fontSize: 16,
      fontWeight: '700',
    },
  });