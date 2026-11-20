import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert, ScrollView, Modal, Vibration } from "react-native";
//importar useWorkout para acceder a los datos desde un componente
import { useWorkout } from "../context/WorkoutContext";
import { useTheme } from "../theme/ThemeContext";
import { useState, useEffect } from "react";
import { workoutService } from "../services/api";
import { setService } from "../services/api";
import { exerciseService } from "../services/api";
import { workoutStorage } from "../services/workoutStorage";
import Toast from "react-native-toast-message";
import  ReanimatedSwipeable  from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Audio } from "expo-av";

//cracion del componente
export default function WorkoutModal() {
    //obtener theme
    const {theme} = useTheme();
    const styles = createStyles(theme);

    //obtener datos del workout
    const {isWorkoutActive, isMinimized, activeWorkout, toggleMinimize, endWorkout} = useWorkout();

    //timer antes del return temprano
    const [workoutSeconds, setWorkoutSeconds] = useState(0);
   //esetado del timer, isnew= true entrenamiento nuevo, comienza a contar isnew= false  inactivo entre,pasado, solo vez el tiempo
    //const [workoutTimerActive, setWorkoutTimerActive] = useState(isNew);

    //guarda el entrenamiento completo que viene del backend
    const [workout, setWorkout] = useState<any>(null);//aun  no tenemos datos
    const [loading, setLoading] = useState(true);//empieza cargando


    //TIMER DE DESCANSO
    //estados de tiempo de descanso
    const [editingRestSetId, setEditingRestSetId] = useState<string | null>(null);
    //valor temporal mientras el usuario escribe
    const [editRestValue, setEditRestValue] = useState('');

    //estados para el timer activo
    //que set(serie) tiene el timer corriendo, si es null no hay timer coorriendo
    const [activeTimerSetId, setActiveTimerSetId] = useState<string | null>(null);
    //segundos restantes del countDown
    const [timerSeconds, setTimerSeconds] = useState(0);

    //ESTADOS PARA EDITAR NOMBRE DEL ENTRENAIENTO INLINE
    const [editingWorkoutName, setEditingWorkoutName] = useState(false);
    const [inlineWorkoutName, setInlineWorkoutName] = useState('');

    //MODAL EGREGAR EJERCICIOS
    //modal para agredar ejercicios al tocar "+" el modal de los ejercicio pasa a estado= true 
    const [addExerciseModal, setAddExerciseModal] = useState(false);
    //estados para el catalogo de ejercicios, todos los ejercicios de la lista
    const [exerciseList, setExerciseList] = useState<any[]>([]);
    //estados para selecionar ejercicios del modal de catalogo de ejercicios, IDs de los ejercicios que el usuario marco
    const [selectedExercises, setSelectedExercises] = useState<string[]>([]);

    //cargar datos del workout
    const loadWorkout = async () => {
        //sino hay un entrenamiento activo sale de la funcion, de lo contrario continua
        if(!activeWorkout?.id) return;

        try {
            setLoading(true);
            console.log('activeWorkout.id:', activeWorkout.id);
            //primero intentar cargar desde AsyncStorage
            const draft = await workoutStorage.get();
            console.log('draft.id:', draft?.id);

            if ( draft && draft.id === activeWorkout.id ) {
                //hay un draft guardado, usarlo
                console.log('draft ejercicios:', draft.exercises?.length || 0);
                setWorkout(draft);
            } else {
                //no hay draft, cargar desde el backend
                setWorkout(activeWorkout);
                console.log('cargando el backend')
                await workoutStorage.create(activeWorkout);

            }
            
        } catch (error) {
            console.log('Error al cargar el entrenamiento:', error);
            
        }finally {
            setLoading(false);
        }
    };

    //cargar lista de ejercicios disponibles
    const loadExerciseList = async () => {
        try {
            const exercises = await exerciseService.getExercises();
            setExerciseList(exercises);
        } catch (error) {
            console.log('Error al cargar ejercicios', error);
            
        }
    };

    //cuando abre el modal, cargar los ejercicios
    useEffect(() => {
        if (addExerciseModal) {
            loadExerciseList();
        }
    }, [addExerciseModal]);

    //
    useEffect(() => {
        if (!isMinimized && activeWorkout?.id) {
            loadWorkout();
        }
    }, [isMinimized, activeWorkout?.id]);
    

    useEffect(() => {
        const interval = setInterval(() => {
            setWorkoutSeconds(prev => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    //reinicia todo cuando cambia el workout
    useEffect(() => {
        setWorkoutSeconds(0);
        setActiveTimerSetId(null);
        setTimerSeconds(0);
    }, [activeWorkout?.id]);
    
    //useEffect para cuenta atras del timer de descando
    //cuando el estado del set cambia se activa el useEffect
    useEffect(() => {
        //vibracion cuenta regresiva
        if (isWorkoutActive && activeTimerSetId && timerSeconds <= 3 && timerSeconds > 0) {
            //vibracion
            Vibration.vibrate(400);
        }

        //si hay timer activo y quedan segundos
        if (activeTimerSetId && timerSeconds > 0) {
            //crear un intervalo que se ejecuta cada 1000ms(1 segundo)
            const interval = setInterval(() => {
                //toma el valor anterior y resta 1
                setTimerSeconds(prev => prev -1);
            }, 1000);
            //limpiar el intervalo cuando el efecto se re-ejecuta
            return () => clearInterval(interval);
        }
        
        

        //si hay timer activo y llego a 0 descando terminado desactiva el timer
        //cuando llegue a 0 vibracion fuerte
        if (isWorkoutActive && activeTimerSetId && timerSeconds === 0 ){
            //vibracion larga y fuerte
            Vibration.vibrate(800);

            //sonido
            const playSounds = async () => {
                try {
                    await Audio.setAudioModeAsync({
                        playsInSilentModeIOS: true,
                        playThroughEarpieceAndroid: true,
                    });
                    const { sound } = await Audio.Sound.createAsync(
                        require('../../assets/sounds/bell.mp3')
                    );

                    await sound.setVolumeAsync(1.0);
                    await sound.playAsync();
                    
                } catch (error) {
                    console.log('Error playing sound:', error);
                }             
            };

            playSounds();

            Toast.show({
                type: 'success',
                text1: '¡Descanso terminado!',
                visibilityTime: 3000,
                position: 'top',
                topOffset: 350
            });
            //desactivar timer
            setActiveTimerSetId(null);
        }
        //observar  estos valores para ejecutar el useEffect
    }, [activeTimerSetId, timerSeconds, isWorkoutActive]);


    //si no hay entrenamiento activo, no mostrar nada
    if (!isWorkoutActive){
        return null;
    }

    //crear funcion para terminar entrenaiento
    const handleCompleteWorkout = async () => {
        console.log('activeWorkout:', activeWorkout);  // ← Agrega esto
        console.log('activeWorkout.id:', activeWorkout?.id);  // ← Y esto
        try {
            //obtner el draft de asyncStorage
            const draft = await workoutStorage.get();

            if (draft && draft.exercises) {
                //solo enviar los ejercicios nuevos (los que tienen exerciseId)
                const newExercises = draft.exercises.filter(
                    (ex: any) => ex.exerciseId
                );
                //enviar cada ejercicio al backend
                for (const exercise of newExercises) {
                    //preparar los sets para el backend
                    const setsData = exercise.sets.map((set: any) => ({
                        setNumber: set.setNumber,
                        weight: set.weight,
                        reps: set.reps,
                        restSeconds: set.restSeconds,
                        completed: set.completed
                    }));

                    //crear ejercicio con sus sets en el backend
                    await workoutService.addExerciseToWorkout(
                        activeWorkout.id,
                        exercise.exerciseId,//id del catalogo
                        setsData
                    );
                }
            }

            //marcar el workout como completado
            await workoutService.completeWorkout(activeWorkout.id, workoutSeconds);

            //eliminar draft de asyncStorage
            await workoutStorage.delete();
            Alert.alert('¡Entrenamiento completado!', 'Buen trabajo 💪');
            endWorkout();
        } catch (error) {
            Alert.alert('Error', 'No se pudo completar el entrenamiento');
        }
    };

    

    const formatTime = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;

        const minsStr = mins < 10 ? '0' + mins : mins;
        const secsStr = secs < 10 ? '0' + secs : secs;

        return minsStr +  ':' + secsStr;
    };



     //funcion para esetados de seleccion de ejercicios del catalogo
    const toggleSelectedExercises = (exercise: any) => {
        //verficar si el id ya esta en la lista
        if (selectedExercises.includes(exercise.id)) {
            //ya esta seleccionado, quitalo
            //crea un nuevo array sin el elemento que queremos quitar
            setSelectedExercises(selectedExercises.filter(id => id !== exercise.id))
        }else {
            //no esta seleccionado, agregalo
            //...(spread) copia todos los elementos y agrega uno nuevo al final
            setSelectedExercises([...selectedExercises, exercise.id]);
        }

    };

    //metodo al momento de cliquear el boton cancelar en el modal
    const handleCancelExercisesModal = () => {
        setAddExerciseModal(false);
        setSelectedExercises([]);
    };

    //funcion para agregar ejercicios al workour desde el catalogo(modal)
    const handleAddExercisesModal = async () => {
        console.log('===DEBUG===');
        console.log('selectedExercises:', selectedExercises);
        console.log('exerciseList:', exerciseList);
        try {
            //crear nuevos ejercicios desde la lista seleccionada
            const newExercises = selectedExercises.map((exerciseId) => {
                //buscar info de ejercicios en el catalogo
                const exerciseInfo = exerciseList.find((e: any) => e.id === exerciseId);
                console.log('exerciseId:', exerciseId);
                console.log('exerciseInfo encontrado:', exerciseInfo);

                //generar id unico (timestamp + ramdom)
                const uniqueId = `${exerciseId}-${Date.now()}-${Math.random().toString(36).substr(2,9)}`;

                return {
                    id: uniqueId,
                    exerciseId: exerciseId, //guarda la referencia al ejercicio origianl
                    exerciseName: exerciseInfo?.name || 'Ejercicio',
                    muscleGroup: exerciseInfo?.muscleGroup || '',
                    notes: '',
                    sets: [
                        {
                            id: `${exerciseId}-set-1`, //id temporal
                            setNumber: 1,
                            weight: 0,
                            reps: 0,
                            completed: false,
                            restSeconds: 120,
                        }
                    ]
                }
            });

            console.log('newExercises:', newExercises);

            //agregar ejercicio al workout actual
            const updatedWorkout = {
                ...workout,
                exercises: [...(workout?.exercises || []), ...newExercises]
            };

            //actulizar pantalla 
            setWorkout(updatedWorkout);
            //guardar en asynStorage
            await workoutStorage.update(updatedWorkout);
            console.log('updatedWorkout:', updatedWorkout.exercises);

            setAddExerciseModal(false);
            setSelectedExercises([]);

        } catch (error) {
            console.log('Error', error);
            Alert.alert('Error', 'no se puso agregar el ejercicio')
            
        }
    };    
    

    //FUNCIONES PARA FORMATO DEL TIEMPO DE DESCANSO

    //formatear mientras escribe
    const formatRestInput = (value: string) => {
        const numbers = value.replace(/\D/g,  ''); //solo numeros
        if (numbers.length === 0) return '0:00';
        if (numbers.length === 1) return `0:0${numbers}`;
        if (numbers.length === 2) return `0:${numbers}`;

        const mins = numbers.slice(0, -2);
        const secs = numbers.slice(-2);
        return `${mins}:${secs}`;
    };

    //convertir formato a segundos 
    const restInputToSeconds = (value: string) => {
        const numbers = value.replace(/\D/g,  '');
        if (numbers.length === 0) return 0;
        if (numbers.length <= 2) return parseInt(numbers);

        const mins = parseInt(numbers.slice(0, -2));
        const secs = parseInt(numbers.slice(-2));
        return (mins * 60) + secs;
    };

    //EDITAR NOMBRE DEL ENTRENAMIENTO

    //iniciar edicion del nombre
    const handleStartEditName = () => {
        setEditingWorkoutName(true);
        setInlineWorkoutName(workout.name || '');
    };

    //guardar nombre editado
    const handleSaveInlineName = async () => {
        console.log('ID del workout: ', activeWorkout.id);
        try {
            const updatedWorkout = {
                ...workout,
                name: inlineWorkoutName
            };

            setWorkout(updatedWorkout);
            await workoutStorage.update(updatedWorkout);
            setEditingWorkoutName(false);
        } catch (error) {
            Alert.alert('Error', 'No se pudo actualizar el nombre');
            
        }
    };



        //ACCIONES SOBRE EL ENTRENAMIENTO 
    //eliminar un entrenamiento
    const handleCancelWorkout = () => {
        //mensaje de alerta
        Alert.alert(
            'Cancelar entrenamiento',
            `¿Seguro que quieres cancelar? Se perdera el progreso.`,
            //array de botones
            [
                {text: 'No', style: 'cancel'},
                {
                    text: 'Si, cancelar', 
                    style: 'destructive', 
                    onPress: async () => {
                        try {
                            //intentar eliminar del backend (ignorar si no existe)
                            await workoutService.deleteWorkout(activeWorkout.id).catch(() => {});
                            
                        } catch (error: any) {
                            //solo ignorar si es 404(no existe), otros errores si importan
                            if (error?.response?.status !== 404) {
                                console.log('Error eliminando del backend:', error);
                            }
                            
                        }
                        //limpiar timer de descanso
                        setActiveTimerSetId(null);
                        setTimerSeconds(0);

                        //siempre limpiar local y cerrar
                        await workoutStorage.delete();
                        //cerrar modal
                        endWorkout();
                    }
                },
            ]
        );
        
    };


    //FUNCION PARA FORMATEAR FECHA
    const formatDate = (dateString: string) => {
        const date = new Date(dateString + 'T00:00:00');
        const today = new Date();

        const days = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

        const dayName = days[date.getDay()];
        const dayNumber = date.getDate();
        const monthName = months[date.getMonth()];
        const year = date.getFullYear();

        //si es otro anio, mostrar el anio
        if (year !== today.getFullYear()) {
            return `${dayName} ${dayNumber} ${monthName} ${year}`;
        }
        return `${dayName} ${dayNumber} ${monthName}`;
    };

        //eliminar ejercicio del entrenaiento
    const handleDeleteExercise = (exerciseId: string, exerciseName: string) => {
        console.log('workout.id:', workout.id);
        console.log('exerciseId:', exerciseId);
        //alerta de eliminacion del ejercicio
        Alert.alert(
            'Eliminar ejercicio',
            `¿Eliminar ${exerciseName} del workout?`,
            //array de botones
            [
                { text: 'Cancelar', style: 'cancel'},
                { 
                    text: 'Eliminar', 
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            //filtrar el ejercicio eliminado
                            const updatedWorkout = {
                                ...workout,
                                exercises: workout.exercises.filter(
                                    (ex: any) => ex.id !== exerciseId
                                )
                            };

                            setWorkout(updatedWorkout);
                            await workoutStorage.update(updatedWorkout);
                            
                        } catch (error) {
                            console.log('Error:', error);
                            Alert.alert('Error', 'No se puede eliminar el ejercicio');
                        }
                    }
                }
            ]
        );
    };

        //ACCIONES SOBRE  LOS SETS

    //metodo para agregar un set(serie)
    const handleAddSet = async (exercise: any) => {
        try {
            //obtener ultimo set del ejercicio
            const lastSet = exercise.sets[exercise.sets.length -1];

            //calcular valores del nuevo set
            const newSetNumber = lastSet ? lastSet.setNumber + 1 : 1;
            const newWeight = lastSet ? lastSet.weight : 0;
            const newReps = lastSet ? lastSet.reps : 0;
            const newRestSeconds = lastSet ? lastSet.restSeconds : 120;
            
            //crear nuevo set con id temporal
            const newSet = {
                id: `${exercise.id}-set-${newSetNumber}`,
                setNumber: newSetNumber,
                weight: newWeight,
                reps: newReps,
                restSeconds: newRestSeconds
            };

            //agregar al workout
            const updatedWorkout = {
                ...workout,
                exercises: workout.exercises.map((ex: any) => {
                    if (ex.id !== exercise.id) {
                        return ex;
                    }
                    return {
                        ...ex,
                        sets: [...ex.sets, newSet]
                    };
                })
            };

            setWorkout(updatedWorkout);
            await workoutStorage.update(updatedWorkout);

        } catch (error) {
            Alert.alert('Error', 'No se pudo agregar el set');
        }
    };

    //funcion para eliminar un set(serie de la rutina)
    const handleDeleteSet = async (exerciseId: string, setId: string) => {
        try {
            const updatedWorkout = {
                //copiamos el entrenamiento
                ...workout,
                //obtenemos los cada ejercicio con .map para transformar elemento
                exercises: workout.exercises.map((exercise: any) => {
                    //sino es el ejercicio que buscamos, dejarlo igual
                    if (exercise.id !== exerciseId) return exercise;

                    //si es el ejercicio, filtrar y renumerar sus sets
                    const filteredSets = exercise.sets
                        //se filtra el set
                        .filter((set: any) => set.id !== setId)
                        //se transforma el set, osea se reenumeran
                        .map((set: any, index: number) => ({
                            ...set,
                            setNumber: index + 1
                        }));
                    return { ...exercise, sets: filteredSets};
                })
            };
            setWorkout(updatedWorkout);
            await workoutStorage.update(updatedWorkout);
        } catch (error) {
            console.log('Error:', error);
            Alert.alert('Error', 'no se pudo eliminar el set');
            
        }
    };


     //funcion para iniciar timer al marcar
    const handleToggleCompleted = async (exerciseId: string, set: any) => {
        try {
            //el simbolo ! invierte al valor
            const newCompleted =  !set.completed;

            const updatedWorkout = {
            ...workout,
            exercises: workout.exercises.map((exercise: any) => {
                if (exercise.id !== exerciseId) {
                    return exercise;
                }
                return {
                    ...exercise,
                    sets: exercise.sets.map((s: any) => {
                        if (s.id !== set.id) {
                            return s;
                        }
                        return { ...s, completed: newCompleted};
                    })
                };
            })
        };

        setWorkout(updatedWorkout);
        await workoutStorage.update(updatedWorkout);

        //si marca como completado y tiene tiempo de descando, iniciar timer
        if (newCompleted && set.restSeconds > 0 ) {
            setActiveTimerSetId(set.id);
            setTimerSeconds(set.restSeconds);
        }
        } catch (error) {
            Alert.alert('Error', 'No se pudo actulizar el set');
            
        } 
    };

    //funcion para cada edicion de set
    //guardar peso del set
    const handleSaveWeight = async (exerciseId: string, setId: string, newWeight: string) => {
        console.log('guardando peso:' , newWeight);
        const weight = parseFloat(newWeight) || 0;

        const updatedWorkout = {
            ...workout,
            exercises: workout.exercises.map((exercise: any) => {
                if (exercise.id !== exerciseId) {
                    return exercise;
                }
                return {
                    ...exercise,
                    sets: exercise.sets.map((set: any) => {
                        if (set.id !== setId) {
                            return set;
                        }
                        return { ...set, weight: weight};
                    })
                };
            })
        };
        setWorkout(updatedWorkout);
        await workoutStorage.update(updatedWorkout);
    };

    //guardar reps del set
    const handleSaveReps = async (exerciseId: string, setId: string, newReps: string) => {
        const reps = parseFloat(newReps) || 0;

        const updatedWorkout = {
            ...workout,
            exercises: workout.exercises.map((exercise: any) => {
                if (exercise.id !== exerciseId) {
                    return exercise;
                }
                return {
                    ...exercise,
                    sets: exercise.sets.map((set: any) => {
                        if (set.id !== setId) {
                            return set;
                        }
                        return { ...set, reps: reps};
                    })
                };
            })
        };
        setWorkout(updatedWorkout);
        await workoutStorage.update(updatedWorkout);
    }
   

    //EDITAR TIEMPO DE DESCANDO

    //funcione para editar el tiempo de descando
    const handleEditRest = (set: any) => {
        console.log('editando set:', set.id);
        //guardar el id del set que vamos a editar
        setEditingRestSetId(set.id);
        console.log('editingRestSetId actualizado')
        //convertir segundos a formato (ejemplo  120 -> 200)
        const mins = Math.floor((set.restSeconds || 0) / 60);
        const secs = (set.restSeconds || 0) % 60;
        const formatted = mins > 0 ? `${mins}${secs.toString().padStart(2, '0')}` : secs.toString(); 

        setEditRestValue(formatted);
        console.log('editrestvalue:', formatted);

    };

    //funcion para guardar el timpo seteado por el uaurio
    const handleSaveRest = async (exerciseId: string, set: any) => {
        console.log('handleSaveRest llamado para set:', set.id);
        //si ya no estamos editando este set, no hacer nada
        if (editingRestSetId !== set.id) {
            console.log('ignorando save, ya no editando este set');
            return;
        }
        console.log('handleSaveRest llamado para set:', set.id);
        try {
            const restSeconds = restInputToSeconds(editRestValue)
            
            const updatedWorkout = {
                ...workout,
                exercises: workout.exercises.map((exercise: any) => {
                    if (exercise.id !== exerciseId) {
                        return exercise;
                    }
                    return {
                        ...exercise,
                        sets: exercise.sets.map((s: any) => {
                            if(s.id !== set.id) {
                                return s;
                            }
                            return { ...s, restSeconds: restSeconds};
                        })
                    };
                })
            };

            setWorkout(updatedWorkout);
            await workoutStorage.update(updatedWorkout);
            setEditingRestSetId(null);
        } catch (error) {
            Alert.alert('Error', 'No se pudo actulizar el tiempo de descanso');
        }
        
    };

    


    //si hay entrenamiento, mostrar el modal
    return (
        <View style={isMinimized ? styles.containerMinimized : styles.containerExpanded}>
            {/* condicional ternario para verificar si la ventana esta minimizada a no */}
            {isMinimized ? (
                <TouchableOpacity style={styles.minimizedBar} onPress={toggleMinimize}>
                    <View style={styles.minimizedContent}>
                        <Text style={styles.minimizedName}>{activeWorkout.name}</Text>
                        {/* timer centrado*/}
                        <Text style={styles.minimizedTimer}>{formatTime(workoutSeconds)}</Text>
                    </View>
                </TouchableOpacity>
                                
            ) : (
                //vista expandida
                <View style={styles.expandedModal}>
                    {/* barra superior fija */}
                    <View style={styles.fixedHeader}>
                        {/* boton minimizar */}
                        <TouchableOpacity style={styles.headerButton} onPress={toggleMinimize}>
                            <Text style={styles.headerIcon}>^</Text>
                        </TouchableOpacity>

                        {/* timer centrado */}    
                        <Text style={styles.headerTimer}>
                            ⏱️ {Math.floor(workoutSeconds / 3600)}:{(Math.floor(workoutSeconds / 60) % 60).toString().padStart(2, '0')}:{(workoutSeconds % 60).toString().padStart(2, '0')}
                        </Text>                      

                        {/* boton para terminar entrenamiento */}
                        <TouchableOpacity style={styles.headerFinishButton} onPress={handleCompleteWorkout}>
                            <Text style={styles.headerFinishText}>TERMINAR</Text>
                        </TouchableOpacity>
                        
                    
                    {/*<Text style={styles.date}>{workout?.date ? formatDate(workout.date) : ''}</Text>*/}
                </View>
                    {/*CONTENIDO QUE ESCROLEA*/}
                    {/* agregar ejecicios al entrenamiento */}
                    {loading ? (
                        <Text style={styles.loadingText}>Cargando...</Text>
                    ) : !workout ? (
                        <Text style={styles.loadingText}>Cargando...</Text>
                    ) : (
                        <>
                            {workout.exercises?.length === 0 ? (
                                    <Text style={styles.empty}>No hay ejercicios aún</Text>
                                ) : (
                                    <FlatList
                                        keyboardShouldPersistTaps="handled"
                                        removeClippedSubviews={false}
                                        ListHeaderComponent={() => (
                                            <View style={styles.scrollHeader}>
                                                {/*nombre editable*/}
                                                {editingWorkoutName ? (
                                                    <TextInput
                                                        style={styles.title}
                                                        value={inlineWorkoutName}
                                                        onChangeText={setInlineWorkoutName}
                                                        autoFocus={true}
                                                        onBlur={handleSaveInlineName}
                                                    />
                                                ):(
                                                    <TouchableOpacity onPress={handleStartEditName}>
                                                        <Text style={styles.title}>{workout?.name || activeWorkout.name}</Text>
                                                    </TouchableOpacity>
                                                )}
                                                <Text style={styles.date}>{workout?.date ? formatDate(workout.date) : ''}</Text>

                                            </View>
                                        )}
                                        //los datos (array de ejercicios)
                                        data={workout.exercises}
                                        //ID unico de cada uno de los datos en este caso de los ejercicios
                                        keyExtractor={(item: any) => item.id}
                                        //renderItem indica como dibujar cada elemento de la lista
                                        renderItem={({ item: exercise }) => (
                                            //tarjeta de ejercicio
                                        <View style={styles.exerciseCard}>
                                            {/* nombre del ejercicio + boton eliminar ejercicio */}
                                            <View style={styles.exerciseHeader}>
                                                <Text style={styles.exerciseName}>{exercise.exerciseName || exercise.name}</Text>
                                        
                                                {/*boton para eliminar ejercicios */}
                                                <TouchableOpacity 
                                                    onPress={() => handleDeleteExercise(exercise.id, exercise.exerciseName)}
                                                >
                                                    <Text style={styles.deleteButton}>x</Text>
                                                </TouchableOpacity>
                                            </View>
                                        
                                            {/* encabezado de las columnas */}
                                            <View style={styles.setHeader}>
                                                <Text style={[styles.setHeaderText, styles.setHeaderSerie]}>Serie</Text>
                                                <Text style={[styles.setHeaderText, styles.setHeaderKg]}>Kg</Text>
                                                <Text style={[styles.setHeaderText, styles.setHeaderRep]}>Rep.</Text>
                                                <Text style={[styles.setHeaderText, styles.setHeaderCheck]}>✓</Text>
                                            </View>

                                            {/* ---------SETS--------*/}
                                            {/* se recorre cada uno de los elementos(sets) del array y se retorna en la ui */}
                                            {exercise.sets?.map((set: any, index: number) => (
                                                <ReanimatedSwipeable
                                                    key={set.id}
                                                    renderRightActions={() => (
                                                        <TouchableOpacity
                                                        style={{backgroundColor: 'red', justifyContent: 'center', paddingHorizontal: 20}} onPress={() => handleDeleteSet(exercise.id, set.id)}>
                                                            <Text style={{color: 'white'}}>Eliminar</Text>
                                                        </TouchableOpacity>
                                                    )}
                                                >
                                                    {/* <View key={index} style={[styles.setContainer, set.completed && styles.setRowCompleted]}> */}
                                                    <View  style={[styles.setContainer, set.completed && styles.setRowComleted]}>
                                                        {/* fila del set: numero, peso, resps, checkbox */}
                                                        <View  style={styles.setRow}>
                                                            {/* numero de serie */}
                                                            <Text style={styles.setNumberBox}>{set.setNumber}</Text>
                                                
                                                            {/*edicion inline peso */}
                                                            {set.completed ? (
                                                                <Text style={styles.setTextCompleted}>{set.weight}</Text>
                                                            ) : (
                                                                <TextInput
                                                                    selectTextOnFocus={true}
                                                                    style={styles.setInputInline}
                                                                    defaultValue={set.weight.toString()}
                                                                    keyboardType="numeric"
                                                                    placeholder=""
                                                                    onEndEditing={(e) => handleSaveWeight(exercise.id, set.id, e.nativeEvent.text)}
                                                                />
                                                            )}  
                                                            {/*edicion inline reps */}
                                                            {set.completed ? (
                                                                <Text style={styles.setTextCompleted}>{set.reps}</Text>
                                                            ) : (
                                                                <TextInput
                                                                    selectTextOnFocus={true}
                                                                    style={styles.setInputInline}
                                                                    defaultValue={set.reps.toString()}
                                                                    keyboardType="numeric"
                                                                    placeholder=""
                                                                    onEndEditing={(e) => handleSaveReps(exercise.id, set.id, e.nativeEvent.text)}
                                                                />
                                                            )}  
                                                            {/* checkbox para marcar serie como completada */}
                                                            <TouchableOpacity
                                                                style={[styles.checkboxSet, set.completed && styles.checkboxSetCompleted]} 
                                                                onPress={() => handleToggleCompleted(exercise.id, set)}
                                                            >
                                                                <Text style={[styles.checkboxSetText, !set.completed && styles.checkboxSetTextIncomplete]}>✓</Text>
                                                        
                                                            </TouchableOpacity>
                                                        </View>
                                                        
                                                        {/*editando tiempo de descanso */}
                                                        {editingRestSetId === set.id ? (
                                                        
                                                            <View style={styles.restEditRow}>
                                                                <View style={styles.restLine}/>
                                                                {/* input editable */}
                                                                <TextInput
                                                                    selectTextOnFocus={true}
                                                                    style={styles.restInput}
                                                                    value={formatRestInput(editRestValue)}
                                                                    onChangeText={(text) => {
                                                                        let numbers = text.replace(/\D/g, '');
                                                                        //si hay mas de 4 figitos, tomar los ultimos 4
                                                                        if (numbers.length > 4) {
                                                                            numbers = numbers.slice(-4);
                                                                        }
                                                                        setEditRestValue(numbers);
                                                                    }}
                                                                    keyboardType="numeric"
                                                                    //teclado aparece automaticamente                                            
                                                                    autoFocus={true}
                                                                    //guardar cuando el usuario sale del input
                                                                    onBlur={() => handleSaveRest(exercise.id, set)}
                                                                        
                                                                />
                                                                <View style={styles.restLine}/>
                                                            </View>
                                                        ) : (
                                                            //texto con el timer
                                                            <TouchableOpacity onPress={() => handleEditRest(set)} style={styles.restRow}>
                                                                <View style={styles.restLine}/>
                                                                <Text style={[styles.restText, activeTimerSetId === set.id && styles.activeTimer]}>
                                                                    {activeTimerSetId === set.id 
                                                                        ? `⏱️ ${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60).toString().padStart(2, '0')}`
                                                                        : `${set.restSeconds ? `${Math.floor(set.restSeconds / 60)}:${(set.restSeconds % 60).toString().padStart(2, '0')}` : '0:00'}`
                                                                    }
                                                                </Text>
                                                                <View style={styles.restLine}/>
                                                            </TouchableOpacity>
                                                        )}  
                                                    </View>
                                                </ReanimatedSwipeable>
                                            ))}
                                            <TouchableOpacity style={styles.addSetButton} onPress={() => handleAddSet(exercise)}>
                                                <Text style={styles.addSetButtonText}>agregar serie</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                />
                                
                            )}

                            {/* BOTON PARA AGREGAR EJERCICO */}
                            <TouchableOpacity style={styles.addExerciseButton} onPress={() => setAddExerciseModal(true)}>
                                <Text style={styles.addExerciseButtonText}>+ agregar ejercicio</Text>
                            </TouchableOpacity>

                            {/* BOTON ELIMINAR ENTRENAMIENTO */}
                            <TouchableOpacity style={styles.deleteWorkoutButton} onPress={handleCancelWorkout}>
                                <Text style={styles.buttonText}>cancelar entrenamiento</Text>
                            </TouchableOpacity>

                        </>
                    )}
                    {/* modal que muestra el catalogo de ejercicios para seleccionar*/}
                    <Modal visible={addExerciseModal} transparent={true} animationType="slide">
                        <View style={styles.modalAddExerciseCatalog}>
                            <View style={styles.modalContent}>
                                <Text style={styles.modalTitleExerciseCatalog}>catalogo de ejercicios</Text>
                                <FlatList 
                                    data={exerciseList} 
                                    keyExtractor={(item: any) => item.id}
                                    renderItem={({item: exercise}) => (
                                        <TouchableOpacity
                                            //al tocar selecciona/deselecciona
                                            onPress={() => toggleSelectedExercises(exercise)}
                                            style={[
                                                styles.catalogExerciseItem,
                                                //esta seleccionado  ,  si esta seleccionado aplica estilo verde
                                                selectedExercises.includes(exercise.id) && styles.catalogExerciseItemSelected
                                            ]}
                                        >
                                            <Text style={styles.catalogExerciseName}>{exercise.name}</Text>
                                            <Text style={styles.catalogExerciseMuscle}>{exercise.muscleGroup}</Text>

                                        </TouchableOpacity>

                                    )}
                                />

                                <View style={styles.modalButtons}>
                                    <TouchableOpacity style={styles.cancelButton} onPress={handleCancelExercisesModal}>
                                        <Text style={styles.cancelButtonText}>Cancelar</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.saveButton} onPress={handleAddExercisesModal}>
                                        <Text style={styles.saveButtonText}>Agregar ({selectedExercises.length})</Text>
                                    </TouchableOpacity>
                                </View>

                            </View>
                        </View>
                    </Modal>  
                </View>
            )} 
        </View>  
    )
}

const createStyles = (theme: any) => StyleSheet.create({
    containerMinimized: {
        bottom: 74,
        left: 0,
        right: 0,
        backgroundColor: theme.cardBackground,
        borderRadius: 15,
    },
    minimizedTouchArea: {
        flex:1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingRight: 20,
    },
    containerExpanded: {
        position: 'absolute',
        top: 45,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.cardBackground,
    },
    minimizedBar: {
        padding: 12,
        backgroundColor: theme.cardBackground,
        borderRadius: 15,
    },
    minimizedContent: {
        alignItems: 'center',
    },
    minimizedName: {
        color: theme.textPrimary,
    },
    minimizedTimer: {
        color: theme.textPrimary,
        fontSize: 14,
        marginTop: 4,
    },
    expandedModal: {
        height: '100%',
        padding: 20,
    },
    fixedHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    headerButton: {
        padding: 8,
    },
    headerIcon: {
        color: '#fff',
        fontSize: 20,
    },
    headerTimer: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    headerFinishButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    headerFinishText: {
        color: '#4dabf7',
        fontSize: 14,
        fontWeight: 'bold',
    },
    scrollHeader: {
        paddingHorizontal: 15,
        paddingVertical: 10,
    },

    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.textPrimary,
    },
    timer: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.textSecondary,
    },
    endButton: {
        backgroundColor: theme.success,
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
    },
    endButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    loadingText: {
        color: theme.textSecondary,
        fontSize: 16,
    },
    infoText: {
        color: theme.textPrimary,
        fontSize: 16,
    },
    content: {
        flex: 1,
    
    
    
    },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    setNumber: {
        flex: 1,
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.textPrimary,
        textAlign: 'center',
    },
    setValue: {
        flex: 2,
        fontSize: 16,
        color: theme.textPrimary,
        textAlign: 'center',
    
    
    },
    addExerciseButton: {
        backgroundColor: theme.primary,
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
    },
    addExerciseButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    modalOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.background,
        justifyContent: 'center',
        padding: 20,
    },
    completeButton: {
        backgroundColor: '#34C759',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
    },
    completeButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    date: {
        fontSize: 16,
        color: '#666',
        marginBottom: 10,
    },

    countExerciseSets: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        padding: 15,
        backgroundColor: theme.cardBackground,
        borderRadius: 9,
        marginBottom: 20,
        
    },
    totalExercises: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 8,
        color: theme.textPrimary,
    },
    totalSets: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 9,
        color: theme.textPrimary,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: theme.textPrimary,
    },
    empty: {
        color: '#888',
        textAlign: 'center',
        marginTop: 20,
    },
    exerciseCard: {
        marginBottom: 20,
        flexDirection: 'column',
        marginHorizontal: -21,
        paddingHorizontal: 20,
    },

    exerciseName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.primary,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    addButton: {
        backgroundColor: '#007AFF',
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addButtonText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    setEditText: {
        fontSize: 14,
        color: '#666',
        marginTop: 5,
        backgroundColor: theme.cardBackground,
    },
    setRowComleted: {
        backgroundColor: 'rgba(52, 199, 89, 0.15)',
        marginHorizontal: -20,
        paddingHorizontal: 20,
    },
    setTextCompleted: {
        flex: 2,
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.textPrimary,
        textAlign: 'center',
        marginHorizontal: 5,
    },
    textX: {
        fontSize: 16,
        color: theme.textPrimary,


    },
    exerciseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    addSetButton: {
        backgroundColor: '#007AFF',
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
    },
    addSetButtonText: {
        color: '#fff',
        fontWeight: 'bold',

    },
    catalogExerciseName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.textPrimary,
    },
    catalogExerciseMuscle: {
        fontSize: 14,
        color: theme.textSecondary,
    },

    setContainer: {
        marginHorizontal: 0,
        paddingVertical: 5,
        borderRadius: 0,
        
    },
    restRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 5,
    },
    restLine: {
        flex: 1,
        maxWidth: 150,
        marginHorizontal: 8,
        height: 2,
        backgroundColor: theme.success,

    },
    restEditRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    restInput: {
        color: '#fff',
        borderWidth: 1,
        borderColor: '#007AFF',
        borderRadius: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        width: 60,
        fontSize: 14,
        textAlign: 'center',
    },
    activeTimer: {
        color: '#007AFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    setNumberBox: {
        flex: 1,
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.textPrimary,
        textAlign: 'center',
    },
    setInputInline: {
        flex: 2,
        borderRadius: 5,
        paddingVertical: 5,
        textAlign: 'center',
        marginHorizontal: 30,
        backgroundColor: theme.inputBackground,
        color: theme.textPrimary,
    },
    checkboxSet: {
        width: 27,
        height: 27,
        borderRadius: 7,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSetCompleted: {
        backgroundColor: theme.success,
        borderBlockColor: theme.success,
    },
    checkboxSetText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    checkboxSetTextIncomplete: {
        color: theme.textSecondary,
    },
    setValues: {
        flexDirection: 'row',
        flex: 1,
        justifyContent: 'space-around',
    },
    catalogExerciseItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#435663',
        backgroundColor: theme.background,
        
    },


    setHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 1,
        marginBottom: 10,
    },
    setHeaderText: {
        color: theme.textSecondary,
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    setHeaderSerie: {
        flex: 1,
        textAlign: 'center',
    },
    setHeaderKg: {
        flex: 2,
        textAlign: 'center',
    },
    setHeaderRep: {
        flex: 2,
        textAlign: 'center',
    },
    setHeaderCheck: {
        flex: 1,
        textAlign: 'center',
    
        
    },
    setRowCompleted: {
        backgroundColor: 'rgba(52, 199, 89, 0.15)',
        alignItems: 'baseline',


    },
    setNUmber: {
        width: 40,
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.textPrimary,
        textAlign: 'center',
    },
    setInput: {
        width: 70,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 16,
        textAlign: 'center',
        backgroundColor: theme.inputBackground,
        color: theme.textPrimary,
    },
    checkBoxCOntainer: {
        width: 40,
        alignItems: 'center',
    },
    timerText: {
        fontSize: 16,
        alignItems: 'center',
        color: '#666',
        marginTop: 5,
    },

    deleteWorkoutButton: {
        backgroundColor: '#FF3B30',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 20,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
        modalAddExerciseCatalog: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: theme.Background,
        borderRadius: 10,
    },
    modalContent: {
        padding: 20,
        borderRadius: 10,
        width: '80%',
        backgroundColor: theme.background,
    },
        modalTitleExerciseCatalog: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
        color: theme.textPrimary,
    },
    
    catalogExerciseItemSelected: {
        backgroundColor: theme.cardBackground,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 15,
    },
    cancelButton: {
        padding: 10,
        flex: 1,
        marginRight: 10,
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#ccc',
    },
    cancelButtonText: {
        color: '#333',
        fontWeight: 'bold',
    },
    saveButton: {
        padding: 10,
        flex: 1,
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#007AFF',
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    deleteButton: {
        color: '#FF3B30',
        fontSize: 18,
        fontWeight: 'bold',
        padding: 5,
    },
    restText: {
        color: theme.textPrimary,
    },
    restSeconsd: {
        color: theme.textPrimary,
    }
 
    

});
