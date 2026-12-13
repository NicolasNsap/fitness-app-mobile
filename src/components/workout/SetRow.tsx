import React, {useRef} from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native";
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable'

interface SetRowProps {
    set: any;//los datos de la serie
    exerciseId: string//id del ejercicio padre
    onToggleCompleted: () => void;//que hacer cuando toca el tik
    onDeleteSet: () => void;//que hacer cuando elimina
    onSaveWeight: (weight: string) => void;//que hacer cuando guarda peso
    onSaveReps: (reps: string) => void;//que hacer cuando guarda reps
    styles: any;
}

//componente
export const SetRow = ({set, exerciseId, onToggleCompleted, onDeleteSet, onSaveWeight, onSaveReps, styles}: SetRowProps) => {
    
    //confirmar eliminacion con Alert(long press)
    const handleLongPress = () => {
        Alert.alert(
            'Eliminar serie',
            `¿Eliminar serie ${set.setNumber}?`,
            [
                {text: 'Cancelar', style: 'cancel'},
                {text: 'Eliminar', style: 'destructive', onPress: onDeleteSet}
            ]
        );
    };

    return(
        <TouchableOpacity
            style={[styles.setContainer, set.completed && styles.setRowComleted]}
            onLongPress={handleLongPress}
            delayLongPress={500}
            activeOpacity={0.8}
        >
            <View style={styles.setRow}>
                {/* Numero de serie */}
                <Text style={styles.setNumberBox}>{set.setNumber}</Text>

                {/* Peso */}
                {set.completed ? (
                    <Text style={styles.setTextCompleted}>{set.weight}</Text>
                ) : (
                    <TextInput
                        selectTextOnFocus={true}
                        style={styles.setInputInline}
                        defaultValue={set.weight.toString()}
                        keyboardType="numeric"
                        onEndEditing={(e) => onSaveWeight(e.nativeEvent.text)}
                    />
                )}

                {/* Reps */}
                {set.completed ? (
                    <Text style={styles.setTextCompleted}>{set.reps}</Text>
                ) : (
                    <TextInput
                        selectTextOnFocus={true}
                        style={styles.setInputInline}
                        defaultValue={set.reps.toString()}
                        keyboardType="numeric"
                        onEndEditing={(e) => onSaveReps(e.nativeEvent.text)}
                    />
                )}

                {/* Checkbox */}
                <TouchableOpacity
                    style={[styles.checkboxSet, set.completed && styles.checkboxSetCompleted]}
                    onPress={onToggleCompleted}
                >
                    <Text style={[styles.checkboxSetText, !set.completed && styles.checkboxSetTextIncomplete]}>
                        ✓
                    </Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    
    );

};

const localStyles = StyleSheet.create({
    deleteButton: {
        backgroundColor: 'red',
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
    },
    deleteText: {
        color: 'white',
        fontWeight: 'bold',
    },
});

export default SetRow;