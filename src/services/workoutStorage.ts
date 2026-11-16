import AsyncStorage from "@react-native-async-storage/async-storage";

const WORKOUT_DRAFT_KEY = 'workout_draft'

export const workoutStorage = {
    //crear un draft
    create: async (workout: any) => {
        //convertir objeto a string
        const workoutString = JSON.stringify(workout);
        //guardar los datos
        await AsyncStorage.setItem(WORKOUT_DRAFT_KEY, workoutString);

    },
    //obtener un draft
    get: async () => {
        //obtener string, busca en AsyncStorage por clave
        const workoutString = await AsyncStorage.getItem(WORKOUT_DRAFT_KEY);


        //si no existe(nada guardado), retornar null
        if(!workoutString) {
            return null;
        }

        //convertir a objeto y retornar
        return JSON.parse(workoutString);  
    },

    //actulizar el draft
    update: async (workout: any) => {
        const workoutString = JSON.stringify(workout);
        await AsyncStorage.setItem(WORKOUT_DRAFT_KEY, workoutString);
    },

    //eliminar
    delete: async () => {
        console.log('eliminando draft...');
        //buscar en Asynctorage
        const exists = await AsyncStorage.getItem(WORKOUT_DRAFT_KEY);
        await AsyncStorage.removeItem(WORKOUT_DRAFT_KEY);
        console.log('Draft eliminado:', exists !== null);
        return exists !== null;
    },

    //verificar si existe
    hasPendingWorkout: async () => {
        const draft = await  AsyncStorage.getItem(WORKOUT_DRAFT_KEY);
        return draft !== null;
    }
    
}