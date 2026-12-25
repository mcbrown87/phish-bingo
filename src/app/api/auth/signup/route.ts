import { Prisma } from '@prisma/client';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { credentialsSchema } from '../../../../server/auth';
import { prisma } from '../../../../server/prisma';

const signupSchema = credentialsSchema.extend({
  name: z.string().trim().min(1).max(100),
});

export async function POST(request: Request) {
  const signup = signupSchema.safeParse(await request.json().catch(() => null));
  if (!signup.success) {
    return Response.json(
      { error: 'Enter a name, a valid email, and a password of at least 8 characters and at most 72 bytes.' },
      { status: 400 },
    );
  }

  const { name, email, password } = signup.data;
  try {
    const passwordHash = await hash(password, 12);
    await prisma.user.create({ data: { name, email, passwordHash } });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return Response.json({ error: 'That email is already registered.' }, { status: 409 });
    }
    return Response.json({ error: 'Could not create your account. Try again.' }, { status: 500 });
  }
}
