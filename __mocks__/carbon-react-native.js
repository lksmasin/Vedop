const React = require('react');
const {
  Text: RNText,
  TextInput: RNTextInput,
  TouchableOpacity,
  View,
} = require('react-native');

const Text = ({ text, children, ...props }) =>
  React.createElement(RNText, props, text ?? children);

const Button = ({ text, onPress, disabled }) =>
  React.createElement(
    TouchableOpacity,
    { onPress, disabled },
    React.createElement(RNText, null, text),
  );

const TextInput = ({ label, ...props }) =>
  React.createElement(
    View,
    null,
    label ? React.createElement(RNText, null, label) : null,
    React.createElement(RNTextInput, props),
  );

const Tile = ({ children, ...props }) =>
  React.createElement(View, props, children);

const Checkbox = ({ label, checked, onPress, id }) =>
  React.createElement(
    TouchableOpacity,
    { onPress: () => onPress(!checked, id) },
    React.createElement(RNText, null, `${checked ? '[x]' : '[ ]'} ${label}`),
  );

const createIcon = () => React.createElement(View, null);

module.exports = {
  forceTheme: () => {},
  createIcon,
  Text,
  Button,
  TextInput,
  Tile,
  Checkbox,
};
