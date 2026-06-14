# VGA — Deployment notes

## Deploy Firestore composite indexes

This project includes a `firestore.indexes.json` file at the repository root which defines the composite indexes required for category + price queries.

Prerequisites:
- Install the Firebase CLI: `npm install -g firebase-tools`
- Authenticate: `firebase login`
- Select your project (optional): `firebase use --add`

To deploy only the Firestore indexes defined in `firestore.indexes.json`:

```bash
firebase deploy --only firestore:indexes
```

To run a full deploy (indexes, storage rules, hosting), you can use the provided `deploy.sh` script.

Make the script executable if needed:

```bash
chmod +x deploy.sh
```
