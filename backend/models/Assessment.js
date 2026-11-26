import mongoose from 'mongoose';

const assessmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required']
    },
    title: {
      type: String,
      required: [true, 'Assessment title is required'],
      trim: true,
      maxlength: 150
    },
    category: {
      type: String,
      enum: ['aptitude', 'technical', 'coding', 'mock_interview'],
      required: [true, 'Assessment category is required']
    },
    totalQuestions: {
      type: Number,
      min: 0,
      default: 0
    },
    correctAnswers: {
      type: Number,
      min: 0,
      default: 0
    },
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: 0
    },
    maxScore: {
      type: Number,
      required: [true, 'Maximum score is required'],
      min: 1
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    responses: [
      {
        questionId: { type: String, trim: true },
        selectedOption: { type: Number },
        isCorrect: { type: Boolean }
      }
    ],
    evaluatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      default: null
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    completedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'assessments'
  }
);

assessmentSchema.pre('validate', function calculatePercentage(next) {
  if (this.maxScore > 0 && typeof this.score === 'number') {
    this.percentage = Number(((this.score / this.maxScore) * 100).toFixed(2));
  }
  next();
});

assessmentSchema.index({ studentId: 1, category: 1, completedAt: -1 });

const Assessment = mongoose.model('Assessment', assessmentSchema);
export default Assessment;

