import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert, Modal, TextInput, ScrollView} from "react-native";
import { useState, useEffect, useCallback } from "react";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { exerciseService, setService, workoutService } from "../services/api";
import { useTheme } from "../theme/ThemeContext";
import ExercisesScreen from "./ExercisesScreen";
import { useWorkout } from "../context/WorkoutContext";
import { workoutStorage } from "../services/workoutStorage";

//{ route } recibe los parametros de navegacion
export default function WorkoutDetailScreen({ route }: any) {
    const {theme} = useTheme();
    const styles = createStyles(theme);

    const {startWorkout} = useWorkout();
    const navigation = useNavigation();
    
    //ESTADOS DEL ENTRENAMIENTO
    //workoutId es el id  del workout que tocamos
    const { workoutId, isNew } = route.params as { workoutId: string, isNew: boolean };//route.params contiene los datos que le  pasamos
    //guarda el entrenamiento completo que viene del backend
    const [workout, setWorkout] = useState<any>(null);//aun  no tenemos datos
    const [loading, setLoading] = useState(true);//empieza cargando

    //TIMER DEL ENTRENAMIENTO
    //estados para el tiempo de entrenaiento(duracion)
    const [workoutSeconds, setWorkoutSeconds] = useState(0);
    //esetado del timer, isnew= true entrenamiento nuevo, comienza a contar isnew= false  inactivo entre,pasado, solo vez el tiempo
    const [workoutTimerActive, setWorkoutTimerActive] = useState(isNew);
    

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

    //EDICION INLINE DE LOS SETS


    //ESETADOS PARA EDITAR NOMBRE DEL ENTRENAIENTO INLINE
    const [editingWorkoutName, setEditingWorkoutName] = useState(false);
    const [inlineWorkoutName, setInlineWorkoutName] = useState('');

    //MODAL EGREGAR EJERCICIOS
    //modal para agredar ejercicios al tocar "+" el modal de los ejercicio pasa a estado= true 
    const [addExerciseModal, setAddExerciseModal] = useState(false);
    //estados para el catalogo de ejercicios, todos los ejercicios de la lista
    const [exerciseList, setExerciseList] = useState([]);
    //estados para selecionar ejercicios del modal de catalogo de ejercicios, IDs de los ejercicios que el usuario marco
    const [selectedExercises, setSelectedExercises] = useState<string[]>([]);


    //corre cada vez que la pantalla aparece en pantalla
    useFocusEffect(
        useCallback(() => {
            loadWorkout();
        }, [workoutId])
        //cuando la pantalla carga ejecuta loadWorkout() una vez
    );


    //useEffect para el timer del entrenamiento
    useEffect(() => {
        if (workoutTimerActive) {
            const interval = setInterval(() => {
                setWorkoutSeconds(prev => prev + 1);
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [workoutTimerActive]);


    //useEffect para cargar ejercicios cuando abre modal
    useEffect(() => {
        //validar si modal esta en true
        if (addExerciseModal === true){
            //cargar la lista de ejercicios del catalogo
            loadExerciseList();
        }
        //observando comportamiento 
    },[addExerciseModal]);


    //useEffect para cuenta atras del timer de descando
    //cuando el estado del set cambia se activa el useEffect
    useEffect(() => {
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
        if (activeTimerSetId && timerSeconds === 0) {
            Alert.alert('¡Descanso terminado!', 'Es hora del siguiente set')
            //desactivar timer
            setActiveTimerSetId(null);
        }
        //observar  estos valores para ejecutar el useEffect
    }, [activeTimerSetId, timerSeconds]);


    //OBTNER DEL BACKEND

    //funcion loadWorkout(cargar entrenamiento), obtener desde el backend
    const loadWorkout = async () => {
        try {
            const data = await workoutService.getWorkoutById(workoutId);
            setWorkout(data);
        }catch (error) {
            console.log('Error:', error);
        }finally{
            setLoading(false);
        }
    };

     //cargar la lista de ejercicios para el modal
    const loadExerciseList = async () => {
        try {
            const exercises = await exerciseService.getExercises();
            setExerciseList(exercises);
        } catch (error) {
            console.log('Error', error);
            
        }
    };

    //ACCIONES SOBRE LOS EJERCICIOS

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
                { text: 'Eliminar', style: 'destructive',
                    onPress: async () => {
                        try {
                            console.log('Enviando a API:', workout.id, exerciseId);
                            await workoutService.removeExerciseFromWorkout(workout.id, exerciseId);
                            loadWorkout();
                        } catch (error) {
                            console.log('Error:', error);
                            Alert.alert('Error', 'No se puede eliminar el ejercicio');
                        }
                    }
                },
            ]
        )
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
        try {
            for (const exerciseId of selectedExercises) {
                await workoutService.addExerciseToWorkout(workoutId, exerciseId, [{ setNumber: 1, weight: 0, reps: 0, restSeconds: 120 }]);
            }
            setAddExerciseModal(false);
            setSelectedExercises([]);
            loadWorkout();

        } catch (error) {
            console.log('Error', error);
            
        }
    };

   

    //ACCIONES SOBRE EL ENTRENAMIENTO 
    //eliminar un entrenamiento
    const handleDeleteWorkout = (workoutId: string, workoutName: string) => {
        //mensaje de alerta
        Alert.alert(
            'Eliminar entrenamiento',
            `¿Eliminar ${workoutName}?`,
            //array de botones
            [
                {text: 'Cancelar', style: 'cancel'},
                {text: 'Eliminar', style: 'destructive', 
                    onPress: async () => {
                        try {
                            await workoutService.deleteWorkout(workoutId);
                            (navigation as any).navigate('MainTabs');
                        } catch (error) {
                            Alert.alert('Error', 'No se puede eliminar el entrenamiento');
                            
                        }
                    }
                },
            ]
        )
        
    };

   


    //crear funcion para terminar entrenaiento
    const handleCompleteWorkout = async () => {
        try {
            //detener el timer
            setWorkoutTimerActive(false);

            await workoutService.completeWorkout(workoutId, workoutSeconds);
            Alert.alert('¡Entrenamiento completado!', 'Buen trabajo 💪');
            (navigation as any).navigate('MainTabs');
        } catch (error) {
            Alert.alert('Error', 'No se pudo completar el entrenamiento');
        }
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
            //llamar a la api
            await setService.createSet(exercise.id, newSetNumber, newWeight, newReps, newRestSeconds);
            //recargar
            loadWorkout();

        } catch (error) {
            Alert.alert('Error', 'No se pudo agregar el set');
        }
    };
   
    //funcion para iniciar timer al marcar
    const handleToggleCompleted = async (set: any) => {
        try {
            //el simbolo ! invierte al valor
            const newCompleted =  !set.completed;
            //llamada a la api
            await setService.updateSet(set.id, set.weight, set.reps, newCompleted, set.restSeconds || 0);
            //si  marca como completado y tiene tiempo de descanso, iniciar timer
            if ( newCompleted && set.restSeconds > 0) {
                setActiveTimerSetId(set.id);
                setTimerSeconds(set.restSeconds);
            }
            //recargar workout
            loadWorkout();            
        } catch (error) {
            Alert.alert('Error', 'No se pudo actulizar el set');
            
        } 
    };

    //funcion para cada edicion de set
    //guardar peso del set
    const handleSaveWeight = async (set: any, newWeight: string) => {
        try {
            const weight = parseFloat(newWeight) || 0;
            await setService.updateSet(set.id, weight, set.reps, set.completed, set.restSeconds || 0);
            loadWorkout();
        } catch (error) {
            Alert.alert('Error', 'no se pudo actualizar el peso');
        }
    };

    //guardar reps del set
    const handleSaveReps = async (set: any, newReps: string) => {
        try {
            const reps = parseFloat(newReps) || 0;
            await setService.updateSet(set.id, set.weight, reps, set.completed, set.restSeconds || 0);
            loadWorkout();
        } catch (error) {
            Alert.alert('Error', 'no se pudo actualizar las repeticiones');
        }
    }
   

    //EDITAR TIEMPO DE DESCANDO

    //funcione para editar el tiempo de descando
    const handleEditRest = (set: any) => {
        //guardar el id del set que vamos a editar
        setEditingRestSetId(set.id);
        //convertir segundos a formato (ejemplo  120 -> 200)
        const mins = Math.floor((set.restSeconds || 0) / 60);
        const secs = (set.restSeconds || 0) % 60;
        const formatted = mins > 0 ? `${mins}${secs.toString().padStart(2, '0')}` : secs.toString(); 

        setEditRestValue(formatted);

    };

    //funcion para guardar el timpo seteado por el uaurio
    const handleSaveRest = async (set: any) => {
        try {
            const restSeconds = restInputToSeconds(editRestValue)
            //llamar a updateSet con el nuevo restSeconds
            await setService.updateSet(set.id, set.weight, set.reps, set.completed, restSeconds);
            //cerrar el modo ediccion
            setEditingRestSetId(null);
            //recargar workout 
            loadWorkout();
            
        } catch (error) {
            Alert.alert('Error', 'No se pudo actulizar el tiempo de descanso');
        }
        
    };

    //EDITAR NOMBRE DEL ENTRENAMIENTO

    //iniciar edicion del nombre
    const handleStartEditName = () => {
        setEditingWorkoutName(true);
        setInlineWorkoutName(workout.name || '');
    };

    //guardar nombre editado
    const handleSaveInlineName = async () => {
        try {
            await workoutService.updateWorkout(workoutId, inlineWorkoutName, workout.notes, workout.durationMinutes);
            setEditingWorkoutName(false);
            loadWorkout();
        } catch (error) {
            Alert.alert('Error', 'No se pudo actualizar el nombre');
            
        }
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

    //funcion para repetir entrenamiento
        const handleRepeatWorkout = async () => {
        try {
            //crear un nuevo workout en backend
            const today = new Date().toISOString().split('T')[0];
            const newWorkout = await workoutService.createWorkout(workout.name, today);

            //copiar ejercicios con sus sets(sin marcar commo completados)
            const copiedExercises = workout.exercises?.map((exercise: any) => ({
                id: `${exercise.exerciseId || exercise.id}-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`,
                exerciseId: exercise.exerciseId || exercise.id,
                exerciseName: exercise.exerciseName || exercise.name,
                muscleGroup: exercise.muscleGroup || '',
                notes: '',
                sets: exercise.sets?.map((set: any, index: number) => ({
                    id: `${exercise.exerciseId || exercise.id}-set-${index + 1}`,
                    setNumber: index + 1,
                    weight: set.weight || 0,
                    reps: set.reps || 0,
                    restSeconds: set.restSeconds || 120,
                    completed: false //no completados
                })) || []
            })) || [];

            //agregar ejercicios al nuevo workout
            const workoutWithExercises = {
                ...newWorkout,
                exercises: copiedExercises
            };

            //guardar el draft
            await workoutStorage.create(workoutWithExercises);

            //iniciar workout y volver al home
            startWorkout(workoutWithExercises);
            navigation.goBack();
        } catch (error) {
            console.log('error al repetir entrenamiento', error);
            Alert.alert('Error', 'no se puede repetir el entrenamiento')
            
        }
    }

    //mientras espera datos del backend
    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" />
            </View>
        );
    };
    //el backend no devolvio datos
    if (!workout) {
        return (
            <View style={styles.container}>
                <Text>No se encontro el workout</Text>
            </View>
        );
    };

    //vista de solo lectura (historial)
    //si isNew es falso quiere decir que es un entrenamiento del historial(ya terminado)
    if (!isNew) {
        console.log('workout.exercises:', JSON.stringify(workout.exercises, null, 2));
        //calcular series por grupo muscular
        //objeto vacio que funcionara como diccionario
        const seriesByMuscle: {[key: string]: number} = {};
        workout.exercises?.forEach((exercise: any) => {
            const muscle = exercise.muscleGroup || 'Otro';
            const setsCount = exercise.sets?.length || 0;
            seriesByMuscle[muscle] = (seriesByMuscle[muscle] || 0) + setsCount; 
        });

        //calcular durancion en minutos
        const durationMin = workout.durationSeconds
            ? Math.round(workout.durationSeconds / 60)
            : null;
        return (
            //contenedor principal
            <View style={[styles.container, { backgroundColor: theme.background}]}>
                <ScrollView style={{flex: 1}}>
                    {/* header */}
                    {/*muestra el nombre del workout y la fecha*/}
                    <View style={{paddingHorizontal: 20, paddingTop: 20}}>
                        <Text style={[styles.title, { color: theme.textPrimary}]}>{workout.name}</Text>
                        <Text style={{ color: theme.textSecondary, marginTop: 5 }}>{formatDate(workout.date)}{durationMin ? ` · ${durationMin} min` : ''}</Text>
                    </View>

                    {/* lista de ejercicios */}
                    {/*chips de musculos*/}

                    <View style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        paddingHorizontal: 20,
                        marginTop: 15,
                        gap: 8
                    }}>

                        {Object.entries(seriesByMuscle).map(([muscle, count]) => (
                            <View key={muscle} style={{
                                backgroundColor: theme.primary + '20',
                                paddingHorizontal: 12,
                                paddingVertical: 6,
                                borderRadius: 15,
                            }}>
                                <Text style={{ color: theme.primary, fontWeight: '600'}}>
                                    {muscle} {count}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/*lista de ejercicios*/}
                    {workout.exercises?.map((exercise: any) => (
                        <View key={exercise.id} style={{paddingHorizontal: 20, marginTop: 20}}>
                            <Text style={{
                                color: theme.textPrimary,
                                fontWeight: 'bold',
                                fontSize: 16,
                                marginBottom: 8
                            }}>
                                {exercise.exerciseName || exercise.name}
                            </Text>

                            {exercise.sets?.map((set: any, index: number) => (
                                <View key={index} style={{
                                    flexDirection: 'row',
                                    paddingVertical: 4
                                }}>
                                    <Text style={{color: theme.textPrimary, width: 25}}>
                                        {set.setNumber}
                                    </Text>
                                    <Text style={{color:theme.textPrimary}}>
                                        {set.weight} kg x {set.reps}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ))}

                    {/*espaciado inferior*/}
                    <View style={{ height: 100}}/>
                </ScrollView>

                {/*boton repetir*/}
                <TouchableOpacity 
                    style={{
                        backgroundColor: theme.primary,
                        marginHorizontal: 20,
                        marginBottom: 30,
                        paddingVertical: 15,
                        borderRadius: 10,
                        alignItems: 'center'
                    }} 
                    onPress={handleRepeatWorkout}>
                    <Text style={{color: 'white', fontWeight: 'bold', fontSize: 18}}>repetir</Text>
                </TouchableOpacity>

            </View>
        )
    }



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
    }



    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    {/* editar el nombre del entrenamiento*/}
                    {editingWorkoutName ? (
                        <TextInput
                            style={styles.title}
                            value={inlineWorkoutName}
                            onChangeText={setInlineWorkoutName}
                            autoFocus={true}
                            onBlur={handleSaveInlineName}
                        />
                    ) : (
                        <TouchableOpacity onPress={handleStartEditName}>
                            <Text style={styles.title}>{workout.name}</Text>
                        </TouchableOpacity>
                    )}
                    <Text style={styles.timerText}>
                        ⏱️ {Math.floor(workoutSeconds / 3600)}:{(Math.floor(workoutSeconds / 60) % 60).toString().padStart(2, '0')}:{(workoutSeconds % 60).toString().padStart(2, '0')}
                    </Text>
                </View>
                {/* boton para terminar entrenamiento */}
                <TouchableOpacity style={styles.completeButton} onPress={handleCompleteWorkout}>
                    <Text style={styles.completeButtonText}>terminar</Text>
                </TouchableOpacity>
                
            </View>

            <Text style={styles.date}>{formatDate(workout.date)}</Text>
            
            {workout.notes && (
                <Text style={styles.notes}>{workout.notes}</Text>
            )}
            {/* tarjeta contador ejercicios y sets*/}
            <View style={styles.countExerciseSets}>
                <Text style={styles.totalExercises}>Ejercicios: {workout.totalExercises}</Text>
                <Text style={styles.totalSets}>Sets: {workout.totalSets}</Text>
            </View>

            {/* titulo de ejercicios y boton de agregar ejercicios */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Ejercicios</Text>
                <TouchableOpacity 
                    style={styles.addButton}
                    onPress={() => setAddExerciseModal(true)}
                >
                    <Text style={styles.addButtonText}>+</Text>
                </TouchableOpacity>
            </View>

            {/* agregar ejecicios al entrenamiento */}
            {workout.exercises?.length === 0 ? (
                <Text style={styles.empty}>No hay ejercicios aún</Text>
            ) : (
                <FlatList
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
                                <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>

                                {/*boton para eliminar ejercicios */}
                                {isNew && (
                                    <TouchableOpacity 
                                        onPress={() => handleDeleteExercise(exercise.id, exercise.exerciseName)}
                                    >
                                        <Text style={styles.deleteButton}>x</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* encabezado de las columnas */}
                            <View style={styles.setHeader}>
                                <Text style={[styles.setHeaderText, styles.setHeaderSerie]}>Serie</Text>
                                <Text style={[styles.setHeaderText, styles.setHeaderKg]}>Kg</Text>
                                <Text style={[styles.setHeaderText, styles.setHeaderRep]}>Rep.</Text>
                                <Text style={[styles.setHeaderText, styles.setHeaderCheck]}>✓</Text>
                            </View>
                            {/* se recorre cada uno de los elementos(sets) del array y se retorna en la ui */}
                            {exercise.sets?.map((set: any, index: number) => (
                                //{/* <View key={index} style={[styles.setContainer, set.completed && styles.setRowCompleted]}> */}
                                <View key={index} style={[styles.setContainer, set.completed && styles.setRowComleted]}>
                                    {/* fila del set: numero, peso, resps, checkbox */}
                                    <View key={index} style={styles.setRow}>
                                        {/* numero de serie */}
                                        <Text style={styles.setNumberBox}>{set.setNumber}</Text>

                                        {/*edicion inline peso */}
                                        {isNew || !set.completed ? (
                                            <TextInput
                                                style={styles.setInputInline}
                                                defaultValue={set.weight.toString()}
                                                keyboardType="numeric"
                                                placeholder=""
                                                onEndEditing={(e) => handleSaveWeight(set, e.nativeEvent.text)}
                                            />

                                        ) : (
                                            <Text style={styles.setTextCompleted}>{set.weight}</Text>
                                        )}
                                        
                                        {/*edicion inline reps */}
                                        {isNew || !set.completed ? (
                                            <TextInput
                                                style={styles.setInputInline}
                                                defaultValue={set.reps.toString()}
                                                keyboardType="numeric"
                                                placeholder=""
                                                onEndEditing={(e) => handleSaveReps(set, e.nativeEvent.text)}
                                            />
                                        ) : (
                                            <Text style={styles.setTextCompleted}>{set.reps}</Text>
                                        )}
                                        

                                        {/* checkbox para marcar serie como completada */}
                                        {isNew && (
                                            <TouchableOpacity
                                                style={[styles.checkboxSet, set.completed && styles.checkboxSetCompleted]} 
                                                onPress={() => handleToggleCompleted(set)}
                                            >
                                                <Text style={[styles.checkboxSetText, !set.completed && styles.checkboxSetTextIncomplete]}>✓</Text>

                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {/*editando tiempo de descanso */}
                                    {editingRestSetId === set.id ? (

                                        <View style={styles.restEditRow}>
                                            <View style={styles.restLine}/>
                                            {/* input editable */}
                                            <TextInput
                                                style={styles.restInput}
                                                value={editRestValue}
                                                onChangeText={setEditRestValue}
                                                keyboardType="numeric"
                                                //teclado aparece automaticamente                                            
                                                autoFocus={true}
                                                //guardar cuando el usuario sale del input
                                                onBlur={() => handleSaveRest(set)}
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
                            ))}
                            {isNew && (
                                <TouchableOpacity style={styles.addSetButton} onPress={() => handleAddSet(exercise)}>
                                    <Text style={styles.addSetButtonText}>agregar serie</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                />
            )}
            {isNew &&(
                <TouchableOpacity style={styles.deleteWorkoutButton} onPress={() => handleDeleteWorkout(workoutId, workout.name)}>
                    <Text style={styles.buttonText}>Eliminar entrenamiento</Text>
                </TouchableOpacity>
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
                            {isNew && (
                                <TouchableOpacity style={styles.saveButton} onPress={handleAddExercisesModal}>
                            
                                    <Text style={styles.saveButtonText}>Agregar ({selectedExercises.length})</Text>
                            
                                </TouchableOpacity>
                            )}
                        </View>

                    </View>

                </View>

            </Modal>   
        </View>
    );

}

const createStyles = (theme: any) => StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        backgroundColor: theme.background,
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
    timerText: {
        fontSize: 16,
        alignItems: 'center',
        color: '#666',
        marginTop: 5,
        
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: theme.textPrimary,
    },
    date: {
        fontSize: 16,
        color: '#666',
        marginBottom: 10,
    },
    notes: {
        fontSize: 14,
        color: '#888',
        marginBottom: 15,
        fontStyle: 'italic',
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
    deleteButton: {
        color: '#FF3B30',
        fontSize: 18,
        fontWeight: 'bold',
        padding: 5,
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
    modalContentEditweight: {
        padding: 20,
        borderRadius: 10,
        width: '80%',
        backgroundColor: theme.cardBackground,
    },
    modalContentEditReps: {
        padding: 20,
        borderRadius: 10,
        width: '80%',
        backgroundColor: theme.cardBackground,
    },
    modalTitleExerciseCatalog: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
        color: theme.textPrimary,
    },
    modalInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 10,
        borderRadius: 8,
        marginBottom: 10,
        fontSize: 16,
    },
    modalInputWeight: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 10,
        borderRadius: 8,
        marginBottom: 10,
        fontSize: 16,
        backgroundColor: theme.cardBackground,
    },
    modalInputReps: {
        borderWidth: 1,
        padding: 10,
        borderRadius: 8,
        marginBottom: 10,
        fontSize: 16,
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
    updateSet: {
        padding: 5,
    },
    deleteSetButton: {
        marginTop: 15,
        alignItems: 'center',
    },
    deleteSetText: {
        color: '#FF3B30',
        fontSize: 14,
    },
    titleHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    editButton: {
        fontSize: 20,
        padding: 5,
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
    setRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        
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
    catalogExerciseItemSelected: {
        backgroundColor: theme.cardBackground,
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
    modalEditSetContainer: {

    },
    restText: {
        color: theme.textPrimary,
    },
 
});
