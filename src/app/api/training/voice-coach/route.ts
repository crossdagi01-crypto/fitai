import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

interface VoiceCommandRequest {
  command: string;
  sessionId?: string;
  exerciseName?: string;
  setNumber?: number;
  repsCompleted?: number;
  weightKg?: number;
  rpe?: number;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: VoiceCommandRequest = await req.json();
    const command = body.command ? body.command.trim().toLowerCase() : '';

    if (!command) {
      return NextResponse.json({
        speakText: "I didn't hear a command. Please try again.",
        action: 'NO_OP'
      });
    }

    logger.info('[VOICE_COACH] Received command:', { command, sessionId: body.sessionId });

    let speakText = '';
    let action = 'NO_OP';
    let dataPayload: any = null;

    // 1. Process "set complete" / "log set"
    if (
      command.includes('complete') ||
      command.includes('done') ||
      command.includes('log set') ||
      command.includes('finished')
    ) {
      action = 'LOG_SET';
      const sessionId = body.sessionId;
      const exerciseName = body.exerciseName || 'Current Exercise';
      const setNumber = body.setNumber || 1;
      const reps = body.repsCompleted ?? 10;
      const weight = body.weightKg ?? null;
      const rpe = body.rpe ?? 8;

      if (sessionId) {
        try {
          const trainingSession = await prisma.trainingSession.findFirst({
            where: { id: sessionId, userId: session.user.id }
          });

          if (trainingSession) {
            const loggedSet = await prisma.exerciseLog.create({
              data: {
                sessionId,
                userId: session.user.id,
                exerciseName,
                setNumber,
                repsCompleted: reps,
                weightKg: weight,
                rpe,
                loggedAt: new Date()
              }
            });

            dataPayload = { logId: loggedSet.id, setNumber, reps, weight };
            speakText = `Excellent work! logged set ${setNumber} of ${exerciseName} with ${reps} reps${weight ? ` at ${weight} kilograms` : ''}. Rest timer is active.`;
          } else {
            speakText = `I couldn't locate session context, but congrats on completing set ${setNumber}!`;
          }
        } catch (dbErr) {
          logger.error('[VOICE_COACH] Failed to auto-log set:', dbErr);
          speakText = `Awesome job! I experienced a database glitch but set ${setNumber} is completed.`;
        }
      } else {
        speakText = `Great job! Logged set ${setNumber}. Starting rest timer now.`;
      }
    }
    // 2. Process "skip exercise" / "next exercise"
    else if (command.includes('skip') || command.includes('next') || command.includes('forward')) {
      action = 'NEXT_EXERCISE';
      speakText = 'Understood. Skipping to the next exercise in your schedule.';
    }
    // 3. Process "start timer" / "rest"
    else if (
      command.includes('timer') ||
      command.includes('start rest') ||
      command.includes('rest timer')
    ) {
      action = 'START_TIMER';
      speakText = 'Rest timer started. Take a deep breath and rehydrate.';
    }
    // 4. Process "what is next?" / query targets
    else if (
      command.includes('what') &&
      (command.includes('next') || command.includes('target') || command.includes('do'))
    ) {
      action = 'GET_TARGETS';
      const sessionId = body.sessionId;
      if (sessionId) {
        const nextExercise = await prisma.sessionExercise.findFirst({
          where: { sessionId },
          orderBy: { orderIndex: 'asc' }
        });
        if (nextExercise) {
          speakText = `Your next exercise is ${nextExercise.exerciseName}. Target is ${nextExercise.sets} sets of ${nextExercise.repsTarget} repetitions.`;
        } else {
          speakText = "I don't see any remaining scheduled exercises for today. You are all set!";
        }
      } else {
        speakText = 'You are currently doing bench press. Aim for 3 sets of 10 repetitions.';
      }
    }
    // 5. Default/Help Command
    else {
      action = 'HELP';
      speakText = `Voice coach connected. You can speak commands like: "Set complete" to log your work, "Next exercise" to skip, or ask "What is next?".`;
    }

    return NextResponse.json({
      success: true,
      command,
      action,
      speakText,
      payload: dataPayload
    });
  } catch (err) {
    logger.error('[VOICE_COACH_ERROR]', err);
    return NextResponse.json({ error: 'Internal voice coach handler error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  // Return configuration parameters for client-side SpeechRecognition
  return NextResponse.json({
    enabled: true,
    language: 'en-US',
    speechRecognitionConfig: {
      continuous: true,
      interimResults: false,
      maxAlternatives: 1
    },
    supportedCommands: [
      {
        trigger: 'set complete / done / log set',
        action: 'LOG_SET',
        description: 'Logs the current set and starts rest'
      },
      {
        trigger: 'next / skip',
        action: 'NEXT_EXERCISE',
        description: 'Proceeds to the next exercise'
      },
      {
        trigger: 'start timer / rest',
        action: 'START_TIMER',
        description: 'Starts the countdown rest timer'
      },
      {
        trigger: 'what is next / target',
        action: 'GET_TARGETS',
        description: 'Reads details of the next exercise'
      }
    ]
  });
}
