const { db, isFirebaseReal, mockDb } = require('./db');

class MockCollectionRef {
  constructor(name) {
    this.name = name;
    this.store = {};
  }
}

const getMockCollection = (name) => {
  if (!mockDb.collections[name]) {
    mockDb.collections[name] = new MockCollectionRef(name);
  }
  return mockDb.collections[name];
};

class FirestoreModel {
  constructor(collectionName, schema = {}, options = {}) {
    this.collectionName = collectionName;
    this.schema = schema;
    this.preHooks = options.preHooks || {};
    this.methods = options.methods || {};
  }

  _wrapDocument(docData, id) {
    if (!docData) return null;
    
    // Create copy and map id and _id
    const wrapped = {
      ...docData,
      id: id,
      _id: id,
    };

    // Bind custom schema methods
    for (const [methodName, fn] of Object.entries(this.methods)) {
      wrapped[methodName] = fn.bind(wrapped);
    }

    // Bind document CRUD & utility helpers
    wrapped.toObject = () => {
      const obj = { ...wrapped };
      delete obj.toObject;
      delete obj.save;
      delete obj.deleteOne;
      delete obj.matchPassword;
      delete obj.isModified;
      return obj;
    };

    wrapped.save = async () => {
      // Execute pre-save hooks (e.g. hashing passwords)
      if (this.preHooks['save']) {
        const hooks = this.preHooks['save'];
        for (const hookFn of hooks) {
          await new Promise((resolve, reject) => {
            const next = (err) => {
              if (err) reject(err);
              else resolve();
            };
            wrapped.isModified = (field) => {
              if (field === 'password') {
                return wrapped.password && !wrapped.password.startsWith('$2a$') && !wrapped.password.startsWith('$2b$');
              }
              return true;
            };
            hookFn.call(wrapped, next);
          });
        }
      }

      // Auto-stamp updatedAt on every save
      wrapped.updatedAt = new Date();

      const cleanData = wrapped.toObject();
      // Remove id and _id fields from stored body
      delete cleanData.id;
      delete cleanData._id;

      // Handle Dates - Firestore needs Date objects or Timestamps, mock db keeps Dates
      if (isFirebaseReal) {
        // Normalize Dates
        for (const [key, val] of Object.entries(cleanData)) {
          if (val instanceof Date) {
            cleanData[key] = val;
          } else if (typeof val === 'string' && !isNaN(Date.parse(val)) && (key.endsWith('At') || key === 'date' && val.includes('-'))) {
            // Only convert string dates if appropriate
            if (key !== 'date') { // Keep 'YYYY-MM-DD' date string as string!
              cleanData[key] = new Date(val);
            }
          }
        }
        await db.collection(this.collectionName).doc(id).set(cleanData, { merge: true });
      } else {
        const col = getMockCollection(this.collectionName);
        col.store[id] = { ...col.store[id], ...cleanData, id, _id: id };
      }
      return wrapped;
    };

    wrapped.deleteOne = async () => {
      if (isFirebaseReal) {
        await db.collection(this.collectionName).doc(id).delete();
      } else {
        const col = getMockCollection(this.collectionName);
        delete col.store[id];
      }
      return true;
    };

    return wrapped;
  }

  async create(data) {
    const docData = { ...data };
    
    // Seed defaults
    for (const [key, value] of Object.entries(this.schema)) {
      if (docData[key] === undefined) {
        if (value.default !== undefined) {
          docData[key] = typeof value.default === 'function' ? value.default() : value.default;
        }
      }
    }

    if (docData.createdAt === undefined) {
      docData.createdAt = new Date();
    }

    const tempId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const wrapped = this._wrapDocument(docData, tempId);
    await wrapped.save();
    return wrapped;
  }

  findById(id) {
    const model = this;
    const builder = {
      _id: id,
      _selectFields: null,

      select(fields) {
        this._selectFields = fields;
        return this;
      },

      async then(resolve, reject) {
        try {
          if (!id) return resolve(null);
          let doc;
          if (isFirebaseReal) {
            const snap = await db.collection(model.collectionName).doc(id).get();
            if (!snap.exists) return resolve(null);
            doc = model._wrapDocument(snap.data(), snap.id);
          } else {
            const col = getMockCollection(model.collectionName);
            const data = col.store[id];
            if (!data) return resolve(null);
            doc = model._wrapDocument(data, id);
          }
          // .select('-password') — strip excluded fields from returned doc
          if (doc && this._selectFields) {
            const fields = this._selectFields.split(' ');
            for (const f of fields) {
              if (f.startsWith('-')) {
                delete doc[f.slice(1)];
              }
            }
          }
          resolve(doc);
        } catch (err) {
          reject(err);
        }
      }
    };
    return builder;
  }

  async findByIdAndUpdate(id, updateData, options = {}) {
    if (!id) return null;
    let doc;
    if (isFirebaseReal) {
      const snap = await db.collection(this.collectionName).doc(id).get();
      if (!snap.exists) return null;
      doc = this._wrapDocument(snap.data(), snap.id);
    } else {
      const col = getMockCollection(this.collectionName);
      const data = col.store[id];
      if (!data) return null;
      doc = this._wrapDocument(data, id);
    }
    // Apply update fields
    for (const [key, val] of Object.entries(updateData)) {
      if (key !== '_id' && key !== 'id') {
        doc[key] = val;
      }
    }
    doc.updatedAt = new Date();
    await doc.save();
    return doc;
  }

  find(query = {}) {
    const builder = {
      model: this,
      filters: { ...query },
      sortOptions: null,
      limitVal: null,
      selectFields: null,

      sort(options) {
        this.sortOptions = options;
        return this;
      },

      limit(num) {
        this.limitVal = num;
        return this;
      },

      select(fields) {
        this.selectFields = fields;
        return this;
      },

      async then(resolve, reject) {
        try {
          let docs = [];
          if (isFirebaseReal) {
            let ref = db.collection(this.model.collectionName);
            const localFilters = {};
            
            // Map simple fields directly to Firestore where clauses; evaluate complex/regex/range filters client-side
            for (const [key, val] of Object.entries(this.filters)) {
              if (val && typeof val === 'object') {
                localFilters[key] = val;
              } else {
                ref = ref.where(key, '==', val);
              }
            }

            const snap = await ref.get();
            snap.forEach(docSnap => {
              const data = docSnap.data();
              // Convert Firestore Timestamps back to JS Date instances for mongoose compatibility
              for (const [k, v] of Object.entries(data)) {
                if (v && typeof v.toDate === 'function') {
                  data[k] = v.toDate();
                }
              }
              docs.push(this.model._wrapDocument(data, docSnap.id));
            });

            if (Object.keys(localFilters).length > 0) {
              docs = docs.filter(doc => {
                for (const [key, valObj] of Object.entries(localFilters)) {
                  const docVal = doc[key];
                  
                  const getValTime = (v) => {
                    if (v instanceof Date) return v.getTime();
                    if (v && typeof v.toDate === 'function') return v.toDate().getTime();
                    const t = Date.parse(v);
                    return isNaN(t) ? v : t;
                  };

                  const docTime = getValTime(docVal);

                  if (valObj.$gte && !(docTime >= getValTime(valObj.$gte))) return false;
                  if (valObj.$lte && !(docTime <= getValTime(valObj.$lte))) return false;
                  if (valObj.$gt && !(docTime > getValTime(valObj.$gt))) return false;
                  if (valObj.$lt && !(docTime < getValTime(valObj.$lt))) return false;
                }
                return true;
              });
            }
          } else {
            const col = getMockCollection(this.model.collectionName);
            let rawDocs = Object.entries(col.store).map(([id, val]) => this.model._wrapDocument(val, id));
            
            docs = rawDocs.filter(doc => {
              for (const [key, val] of Object.entries(this.filters)) {
                const docVal = doc[key];
                if (val && typeof val === 'object') {
                  const getValTime = (v) => {
                    if (v instanceof Date) return v.getTime();
                    const t = Date.parse(v);
                    return isNaN(t) ? v : t;
                  };
                  const docTime = getValTime(docVal);
                  if (val.$gte && !(docTime >= getValTime(val.$gte))) return false;
                  if (val.$lte && !(docTime <= getValTime(val.$lte))) return false;
                  if (val.$gt && !(docTime > getValTime(val.$gt))) return false;
                  if (val.$lt && !(docTime < getValTime(val.$lt))) return false;
                } else {
                  if (docVal !== val) return false;
                }
              }
              return true;
            });
          }

          // Sorting logic
          if (this.sortOptions) {
            let sortField = '';
            let sortDirection = 'asc';

            if (typeof this.sortOptions === 'string') {
              if (this.sortOptions.startsWith('-')) {
                sortField = this.sortOptions.substring(1);
                sortDirection = 'desc';
              } else {
                sortField = this.sortOptions;
                sortDirection = 'asc';
              }
            } else if (typeof this.sortOptions === 'object') {
              const entries = Object.entries(this.sortOptions);
              if (entries.length > 0) {
                sortField = entries[0][0];
                sortDirection = entries[0][1] === -1 || entries[0][1] === 'desc' ? 'desc' : 'asc';
              }
            }

            if (sortField) {
              docs.sort((a, b) => {
                let valA = a[sortField];
                let valB = b[sortField];
                
                const getValComparable = (v) => {
                  if (v instanceof Date) return v.getTime();
                  if (v && typeof v.toDate === 'function') return v.toDate().getTime();
                  if (typeof v === 'string' && !isNaN(Date.parse(v))) return new Date(v).getTime();
                  return v;
                };

                const compA = getValComparable(valA);
                const compB = getValComparable(valB);

                if (compA === undefined || compA === null) return 1;
                if (compB === undefined || compB === null) return -1;

                if (typeof compA === 'string' && typeof compB === 'string') {
                  return sortDirection === 'desc' ? compB.localeCompare(compA) : compA.localeCompare(compB);
                }
                return sortDirection === 'desc' ? compB - compA : compA - compB;
              });
            }
          }

          if (this.limitVal !== null) {
            docs = docs.slice(0, this.limitVal);
          }

          resolve(docs);
        } catch (err) {
          reject(err);
        }
      }
    };

    return builder;
  }

  findOne(query = {}) {
    const builder = {
      model: this,
      filters: { ...query },
      sortOptions: null,
      selectFields: null,

      sort(options) {
        this.sortOptions = options;
        return this;
      },

      select(fields) {
        this.selectFields = fields;
        return this;
      },

      async then(resolve, reject) {
        try {
          const list = await this.model.find(this.filters).sort(this.sortOptions).limit(1);
          let doc = list.length > 0 ? list[0] : null;
          // Handle .select('+password') or .select('-password') field filtering
          if (doc && this._selectFields) {
            const fields = this._selectFields.split(' ');
            for (const f of fields) {
              if (f.startsWith('-')) {
                delete doc[f.slice(1)];
              }
              // '+field' means include — field is already present, no action needed
            }
          }
          resolve(doc);
        } catch (err) {
          reject(err);
        }
      }
    };

    return builder;
  }

  async countDocuments(query = {}) {
    const list = await this.find(query);
    return list.length;
  }

  async deleteMany(query = {}) {
    const list = await this.find(query);
    for (const doc of list) {
      await doc.deleteOne();
    }
    return { deletedCount: list.length };
  }

  async aggregate(pipeline) {
    let results = await this.find({});
    results = results.map(doc => doc.toObject());

    for (const stage of pipeline) {
      if (stage.$match) {
        const match = stage.$match;
        results = results.filter(doc => {
          for (const [key, filterVal] of Object.entries(match)) {
            const docVal = doc[key];
            if (filterVal && typeof filterVal === 'object') {
              const getValTime = (v) => {
                if (v instanceof Date) return v.getTime();
                const t = Date.parse(v);
                return isNaN(t) ? v : t;
              };
              const docTime = getValTime(docVal);
              if ('$gte' in filterVal && !(docTime >= getValTime(filterVal.$gte))) return false;
              if ('$lte' in filterVal && !(docTime <= getValTime(filterVal.$lte))) return false;
              if ('$gt' in filterVal && !(docTime > getValTime(filterVal.$gt))) return false;
              if ('$lt' in filterVal && !(docTime < getValTime(filterVal.$lt))) return false;
            } else {
              if (docVal !== filterVal) return false;
            }
          }
          return true;
        });
      } else if (stage.$group) {
        const group = stage.$group;
        const groupField = group._id;
        
        const grouped = {};
        for (const doc of results) {
          let keyVal = null;
          if (groupField === null) {
            keyVal = null;
          } else if (typeof groupField === 'string' && groupField.startsWith('$')) {
            keyVal = doc[groupField.substring(1)];
          } else if (typeof groupField === 'object' && groupField.$dateToString) {
            const dateField = groupField.$dateToString.date.substring(1);
            const rawDate = doc[dateField];
            if (rawDate) {
              const dateObj = rawDate instanceof Date ? rawDate : new Date(rawDate);
              keyVal = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
            } else {
              keyVal = 'unknown';
            }
          }
          
          const groupKey = String(keyVal);
          if (!grouped[groupKey]) {
            grouped[groupKey] = [];
          }
          grouped[groupKey].push(doc);
        }
        
        const groupResults = [];
        for (const [keyVal, docs] of Object.entries(grouped)) {
          const item = { _id: keyVal === 'null' || keyVal === 'undefined' ? null : keyVal };
          for (const [outKey, accObj] of Object.entries(group)) {
            if (outKey === '_id') continue;
            if (accObj.$sum) {
              const sumVal = accObj.$sum;
              if (typeof sumVal === 'number') {
                item[outKey] = docs.length * sumVal;
              } else if (typeof sumVal === 'string' && sumVal.startsWith('$')) {
                const fieldName = sumVal.substring(1);
                item[outKey] = docs.reduce((acc, d) => acc + (Number(d[fieldName]) || 0), 0);
              }
            }
          }
          groupResults.push(item);
        }
        results = groupResults;
      } else if (stage.$sort) {
        const sort = stage.$sort;
        const [sortField, sortDir] = Object.entries(sort)[0];
        results.sort((a, b) => {
          const valA = a[sortField];
          const valB = b[sortField];
          if (valA < valB) return sortDir === 1 ? -1 : 1;
          if (valA > valB) return sortDir === 1 ? 1 : -1;
          return 0;
        });
      }
    }
    return results;
  }
}

module.exports = FirestoreModel;
