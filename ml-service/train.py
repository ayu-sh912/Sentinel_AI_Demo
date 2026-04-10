from model import SentinelModel

if __name__ == "__main__":
    ml_system = SentinelModel()
    ml_system.train_synthetic()
    ml_system.save()
