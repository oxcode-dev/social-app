import express from 'express';
import swaggerUi from 'swagger-ui-express';

import { authRouter } from './authRoute.ts';
import { passwordResetRouter } from './passwordResetRouter.ts';
import { profileRouter } from './profileRouter.ts';
import { postsRouter } from './postRouter.ts';
import { conversationRouter } from './conversationRoute.ts';
import { userRouter } from './userRoute.ts';
import { followingsRouter } from './followingsRoute.ts';
import { notificationRouter } from './notificationRoute.ts';
import { commentRouter } from './commentRoute.ts';
import { mediaRouter } from './mediaRoute.ts';
import { moderationRouter } from './moderationRoute.ts';
import { openApiDocument } from '../config/swagger.ts';
import { metricsRegistry } from '../config/metrics.ts';

const routes = (app: express.Application) => {
    app.use('/api/auth', authRouter)
    app.use('/api/password', passwordResetRouter)
    app.use('/api/profile', profileRouter)
    app.use('/api/posts', postsRouter)
    app.use('/api/comments', commentRouter)
    app.use('/api/conversations', conversationRouter)
    app.use('/api/users', userRouter)
    app.use('/api/followings', followingsRouter)
    app.use('/api/notifications', notificationRouter)
    app.use('/api/media', mediaRouter)
    app.use('/api/moderation', moderationRouter)

    app.get('/api/test', (_req, res) => {
        res.status(200).json({ status: 'success', message: 'API is available' });
    });

    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

    app.get('/metrics', async (_req, res) => {
        res.setHeader('Content-Type', metricsRegistry.contentType);
        res.status(200).send(await metricsRegistry.metrics());
    });
}

export default routes






