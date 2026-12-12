const user = ['readOwn', 'createOwn', 'updateOwn', 'deleteOwn', 'seeRooms'];

const admin = [...user, 'handleRooms', 'handleBookings', 'handleUsers'];

export const permissions = { user, admin };
export const ROLES = Object.keys(permissions);
