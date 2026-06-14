#!/usr/bin/env bash
set -e

# Deploy Firestore composite indexes defined in firestore.indexes.json
firebase deploy --only firestore:indexes

# Deploy Firebase Storage rules and content
firebase deploy --only storage

# Deploy Firebase Hosting (static site)
firebase deploy --only hosting
